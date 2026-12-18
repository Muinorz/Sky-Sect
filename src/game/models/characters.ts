import * as THREE from 'three';
import { LN, TC } from '../constants';
import {
  createBlobShadow,
  dimColor,
  gBox,
  gCone,
  gCyl,
  gDodeca,
  gGourd,
  gIco,
  gLowPolyHead,
  gOcta,
  gTaperedBox,
  gTorus,
  grp,
  mkMesh,
} from '../materials';
import { batchStaticMeshes } from '../meshBatch';
import { getCharSkinDef } from '../skins';
import {
  EYE_COLOR_GLOW,
  EYE_COLOR_PALETTE,
  FEMALE_HAIR_STYLE_LABELS,
  HAIR_COLOR_PALETTE,
  SKIN_BLUSH_PALETTE,
  SKIN_NOSE_PALETTE,
  SKIN_TONE_PALETTE,
  resolveVillagerBodyMetrics,
} from '../appearance';
import type { MonsterGroupId } from '../tower';
import type {
  AvatarRig,
  EquippedSlotVisual,
  VillagerProfile,
  WorkerSpecialtyId,
} from '../../types/game';

/**
 * Computes the minimum body Y offset needed so neither boot sole nor toe tip
 * dips below local ground y = 0 under body forward lean (`bodyPitchX`) and leg swings (`lx`, `rx`).
 * Naturally stays negative when legs are raised horizontally (e.g. sitting), preserving seated poses.
 */
function computeMinBodyYForFeet(
  hipY: number,
  soleLen: number,
  zHeel: number,
  zToe: number,
  bodyPitchX: number,
  lx: number,
  rx: number
): number {
  const hipWorldY = hipY * Math.cos(bodyPitchX);
  let lowestY = Infinity;
  for (let i = 0; i < 2; i++) {
    const phi = bodyPitchX + (i === 0 ? lx : rx);
    const s = Math.sin(phi);
    const drop = Math.max(zToe * s, zHeel * s);
    const y = hipWorldY - soleLen * Math.cos(phi) - drop;
    if (y < lowestY) lowestY = y;
  }
  return -lowestY;
}

export function computeAvatarMinBodyY(bodyPitchX: number, lx: number, rx: number, isMaster = false): number {
  return isMaster
    ? computeMinBodyYForFeet(0.365, 0.358, -0.053, 0.133, bodyPitchX, lx, rx)
    : computeMinBodyYForFeet(0.462, 0.46, -0.085, 0.185, bodyPitchX, lx, rx);
}

export function computeVillagerMinBodyY(bodyPitchX: number, lx: number, rx: number): number {
  return computeMinBodyYForFeet(0.229, 0.227, -0.037, 0.103, bodyPitchX, lx, rx);
}

export const GEAR_VISUAL_PALETTE = [
  { primary: 0x8b6742, trim: 0xb9945a, trimEm: 0 },
  { primary: 0x3b7a62, trim: 0xd8e2ec, trimEm: 0 },
  { primary: 0x2c568c, trim: 0x7ad0ff, trimEm: 0x183854 },
  { primary: 0x8f1d2c, trim: 0xffd23a, trimEm: 0x664400 },
] as const;

export function resolveGearAccentHex(
  vis: EquippedSlotVisual | undefined,
  fallback: number
): number {
  if (!vis) return fallback;
  if (vis.fxColor != null) return vis.fxColor;
  return GEAR_VISUAL_PALETTE[Math.max(0, Math.min(3, vis.rarity))]?.trim ?? fallback;
}

const pick = <T,>(a: T[]): T => a[(Math.random() * a.length) | 0];

const tierOf = (h: AvatarRig) => Math.max(h.w, h.a);

const CLOTH_OPTS = { tex: 'none' as const, roughness: 0.68, metalness: 0.05 };
const SKIN_OPTS = { tex: 'none' as const, roughness: 0.58, metalness: 0.02 };
const HAIR_OPTS = { tex: 'none' as const, roughness: 0.48, metalness: 0.1 };
const METAL_GOLD = { tex: 'none' as const, roughness: 0.22, metalness: 0.86 };
const METAL_STEEL = { tex: 'none' as const, roughness: 0.2, metalness: 0.88 };
const DARK_IRON = { tex: 'none' as const, roughness: 0.28, metalness: 0.82 };
const SPIRIT_GEM = { tex: 'none' as const, roughness: 0.1, metalness: 0.22, emissiveIntensity: 1.15, unique: true };

export interface LineageOutfitTheme {
  primary: number;
  secondary: number;
  inner: number;
  sash: number;
  trim: number;
  gem: number;
  emissive: number;
  capeStyle:
    | 'scarf'
    | 'swallowtail'
    | 'mantle'
    | 'sorcerer'
    | 'shawl'
    | 'tactician'
    | 'artisan'
    | 'colossus'
    | 'lancer'
    | 'gunner'
    | 'daoist'
    | 'brawler'
    | 'shadow'
    | 'titan';
}

export const LINEAGE_OUTFIT_THEMES: Record<number, LineageOutfitTheme> = {
  [-1]: {
    primary: 0xd8cab2,
    secondary: 0x7a654b,
    inner: 0xf8f3ea,
    sash: 0x5c422a,
    trim: 0xa48252,
    gem: 0xb8d8c8,
    emissive: 0x000000,
    capeStyle: 'scarf',
  },
  0: {
    primary: 0xaa1f2e, // Crimson Swordmaster
    secondary: 0x1b1f2e,
    inner: 0xf7f2ea,
    sash: 0x26141a,
    trim: 0xe8eff8,
    gem: 0xff5a5a,
    emissive: 0x33080e,
    capeStyle: 'swallowtail',
  },
  1: {
    primary: 0x225c40, // Jade-Bronze Vanguard Armor
    secondary: 0x423123,
    inner: 0xe6dcc6,
    sash: 0x3b2414,
    trim: 0xdca846,
    gem: 0x54e888,
    emissive: 0x0a2416,
    capeStyle: 'mantle',
  },
  2: {
    primary: 0x2148a8, // Royal Sapphire & Violet Elementalist
    secondary: 0x5c2ca6,
    inner: 0xeef5ff,
    sash: 0x18224c,
    trim: 0x6ce0ff,
    gem: 0x60e8ff,
    emissive: 0x122658,
    capeStyle: 'sorcerer',
  },
  3: {
    primary: 0x2c8c6c, // Fresh Jade & Lotus-Blossom Alchemist
    secondary: 0xf078b4,
    inner: 0xfef7ec,
    sash: 0xb44278,
    trim: 0xf2ce72,
    gem: 0x7effb8,
    emissive: 0x0d3626,
    capeStyle: 'shawl',
  },
  4: {
    primary: 0xb86c18, // Imperial Amber & Slate-Teal Tactician
    secondary: 0x1e3c4c,
    inner: 0xf7efe0,
    sash: 0x26241d,
    trim: 0xffcf48,
    gem: 0xffc844,
    emissive: 0x3a2006,
    capeStyle: 'tactician',
  },
  5: {
    primary: 0xb88438, // Warm Golden-Earth Artisan Steward
    secondary: 0x366a58,
    inner: 0xf7efde,
    sash: 0x4a301a,
    trim: 0xf0c254,
    gem: 0x78e8a8,
    emissive: 0x281a06,
    capeStyle: 'artisan',
  },
  6: {
    primary: 0xb84018, // Fiery Heavy Greatsword Breaker
    secondary: 0x2a1a16,
    inner: 0xf7eee2,
    sash: 0x3b1e10,
    trim: 0xffa838,
    gem: 0xff7838,
    emissive: 0x361006,
    capeStyle: 'colossus',
  },
  7: {
    primary: 0x1a6c9e, // Azure Sky Lancer
    secondary: 0x1a2844,
    inner: 0xeef8ff,
    sash: 0x16324a,
    trim: 0x8ae6ff,
    gem: 0x38c8ff,
    emissive: 0x0a2844,
    capeStyle: 'lancer',
  },
  8: {
    primary: 0x9e5e18, // Brass Siege Marksman
    secondary: 0x222630,
    inner: 0xf5ecdc,
    sash: 0x2e2214,
    trim: 0xffc448,
    gem: 0xffb444,
    emissive: 0x2c1a06,
    capeStyle: 'gunner',
  },
  9: {
    primary: 0x5c2e9c, // Violet Taoist Mystic
    secondary: 0x22163c,
    inner: 0xf6f0ff,
    sash: 0x381a62,
    trim: 0xe0b4ff,
    gem: 0xb682ff,
    emissive: 0x241046,
    capeStyle: 'daoist',
  },
  10: {
    primary: 0xc44c1c, // Crimson-Amber Qi Brawler
    secondary: 0x2c1c18,
    inner: 0xf8efe6,
    sash: 0x482210,
    trim: 0xffbe54,
    gem: 0xffa040,
    emissive: 0x361408,
    capeStyle: 'brawler',
  },
  11: {
    primary: 0x261c38, // Midnight Shadow Assassin
    secondary: 0x481a54,
    inner: 0xe6dcef,
    sash: 0x1a1228,
    trim: 0xd888ff,
    gem: 0xc864ff,
    emissive: 0x220a34,
    capeStyle: 'shadow',
  },
  12: {
    primary: 0x289a48, // Emerald Titan (Hulk-style green & purple pants/sash vibe)
    secondary: 0x582c86,
    inner: 0xdfffe8,
    sash: 0x3b1d5e,
    trim: 0x70ff98,
    gem: 0x34e86a,
    emissive: 0x104a22,
    capeStyle: 'titan',
  },
};

export function getLineageOutfitTheme(ln = -1, charSkinId?: string): LineageOutfitTheme {
  const base = LINEAGE_OUTFIT_THEMES[ln] ?? LINEAGE_OUTFIT_THEMES[-1];
  if (ln >= 0 && charSkinId) {
    const skin = getCharSkinDef(charSkinId);
    if (skin) {
      return {
        ...base,
        ...skin.theme,
      };
    }
  }
  return base;
}

function buildLineageBackMount(
  bd: THREE.Group,
  isMaster: boolean,
  f: number,
  tier: number,
  ln: number,
  theme: LineageOutfitTheme,
  trimCol: number,
  trimEm: number,
  trimOpts: Record<string, any>
): THREE.Group {
  const o = isMaster ? 0x9e162a : theme.primary;
  const lin = isMaster ? 0x520a16 : theme.secondary;
  const tr = isMaster ? 0xffd23a : trimCol;
  const te = isMaster ? 0x7a5900 : trimEm;
  const capeStyle = isMaster ? 'sorcerer' : theme.capeStyle;
  const pv = grp(bd, 0, 0.916, f ? -0.176 : -0.174);
  pv.rotation.x = 0.12;

  const broochY = f ? 0.946 : 0.912;
  const fCollarZ = -0.056;
  const fCollarZScale = 0.48;
  const mCollarZ = -0.02;
  const mCollarZScale = 0.58;

  if (capeStyle === 'scarf') {
    // Novice: crisp hexagonal cloth shoulder collar + sleek draped back ribbon
    const scarfCol = mkMesh(
      gCyl(0.185, 0.255, 0.048, 6),
      lin,
      0,
      0.916,
      f ? fCollarZ : mCollarZ,
      bd,
      0,
      CLOTH_OPTS
    );
    scarfCol.rotation.y = Math.PI / 6;
    scarfCol.scale.z = f ? fCollarZScale : mCollarZScale;
    mkMesh(gTaperedBox(f ? 0.21 : 0.24, 0.018, f ? 0.17 : 0.19, 0.014, 0.22), lin, 0, -0.1, 0.02, pv, 0, CLOTH_OPTS);
    mkMesh(gTaperedBox(0.048, 0.016, 0.032, 0.014, 0.14), tr, 0.05, -0.24, 0.025, pv, 0, CLOTH_OPTS).rotation.z = -0.14;
    bd.userData.cp = pv;
    return pv;
  }

  if (capeStyle === 'artisan') {
    // สายบำรุง (ln=5): Artisan sage shoulder wrap + woven steward backpack & blueprint scroll
    const shawl = mkMesh(gCyl(0.2, 0.305, 0.064, 6), lin, 0, 0.902, f ? fCollarZ : mCollarZ, bd, 0, CLOTH_OPTS);
    shawl.rotation.y = Math.PI / 6;
    shawl.scale.z = f ? fCollarZScale : mCollarZScale;
    mkMesh(gTaperedBox(f ? 0.27 : 0.31, 0.022, f ? 0.25 : 0.27, 0.02, 0.28), lin, 0, -0.14, 0, pv, 0, CLOTH_OPTS);
    // Woven steward supply pack + blueprint scroll + brass ruler
    mkMesh(gTaperedBox(0.22, 0.12, 0.25, 0.14, 0.28), 0x8e5d32, 0, -0.16, -0.055, pv, 0, CLOTH_OPTS);
    mkMesh(gTaperedBox(0.23, 0.13, 0.24, 0.14, 0.05), 0x6b421f, 0, -0.02, -0.055, pv, 0, CLOTH_OPTS);
    mkMesh(gCyl(0.026, 0.026, 0.24, 6), 0xf3e6c4, -0.09, -0.05, -0.12, pv, 0, CLOTH_OPTS).rotation.z = 0.34;
    mkMesh(gOcta(0.036, 0), theme.gem, 0, -0.13, -0.13, pv, dimColor(theme.gem), { tex: 'none', roughness: 0.18 });
    mkMesh(gOcta(f ? 0.026 : 0.034, 0), theme.gem, 0, broochY, f ? 0.098 : 0.15, bd, dimColor(theme.gem), { tex: 'none', roughness: 0.2 });
    bd.userData.cp = pv;
    return pv;
  }

  if (capeStyle === 'shawl') {
    // สายโอสถ (ln=3): Crisp hexagonal lotus-petal apothecary shawl + woven herb basket + floating elixir halo
    const shawl = mkMesh(gCyl(0.205, 0.325, 0.088, 6), lin, 0, 0.898, f ? fCollarZ : mCollarZ, bd, 0, CLOTH_OPTS);
    shawl.rotation.y = Math.PI / 6;
    shawl.scale.z = f ? fCollarZScale : 0.6;
    const shawlTrim = mkMesh(gCyl(0.315, 0.335, 0.026, 6), tr, 0, 0.854, f ? fCollarZ : mCollarZ, bd, te, trimOpts);
    shawlTrim.rotation.y = Math.PI / 6;
    shawlTrim.scale.z = f ? fCollarZScale : 0.6;
    // Soft twin lotus-pink silk shoulder ribbons trailing gently
    for (const s of [-1, 1]) {
      const rib = mkMesh(gTaperedBox(0.075, 0.02, 0.095, 0.016, 0.36), lin, s * 0.12, -0.18, 0.005, pv, 0, CLOTH_OPTS);
      rib.rotation.z = s * 0.18;
      mkMesh(gTaperedBox(0.09, 0.024, 0.095, 0.02, 0.03), tr, s * 0.14, -0.36, 0.005, pv, te, trimOpts).rotation.z = s * 0.18;
    }
    // Woven Bamboo Herb Basket (`กวยสมุนไพร`) strapped on back with sprouting spirit herbs & lotus gem
    const basket = mkMesh(gCyl(0.135, 0.095, 0.24, 8), 0xa8763c, 0, -0.16, -0.065, pv, 0, CLOTH_OPTS);
    basket.rotation.x = -0.08;
    mkMesh(gTorus(0.132, 0.016, 4, 8), 0x734a20, 0, -0.045, -0.075, pv, 0, CLOTH_OPTS).rotation.x = Math.PI / 2;
    for (const [hx, hz, rotZ, colH] of [
      [-0.05, -0.07, 0.32, 0x52d87a],
      [0.04, -0.08, -0.28, 0x78f09c],
      [0, -0.05, 0.06, 0x3eb868],
    ] as [number, number, number, number][]) {
      const leaf = mkMesh(gCone(0.036, 0.15, 4), colH, hx, 0.025, hz, pv, 0x165e32, CLOTH_OPTS);
      leaf.rotation.z = rotZ;
    }
    // Luminous pink lotus bud & subtle emerald pill halo behind basket
    mkMesh(gOcta(0.044, 0), 0xff8ad4, 0, 0.04, -0.07, pv, 0xe048a8, { tex: 'none', roughness: 0.15 });
    // Front lotus clasp
    mkMesh(gOcta(f ? 0.028 : 0.034, 0), 0xff8ad4, 0, broochY, f ? 0.098 : 0.152, bd, 0xd04098, { tex: 'none', roughness: 0.18 });
    bd.userData.cp = pv;
    return pv;
  }

  if (capeStyle === 'mantle') {
    // สายกายา (ln=1): Heavy armored war-mantle + hexagonal shoulder pelt
    const mCol = mkMesh(gCyl(0.23, 0.34, 0.068, 6), lin, 0, 0.902, f ? fCollarZ : mCollarZ, bd, 0, CLOTH_OPTS);
    mCol.rotation.y = Math.PI / 6;
    mCol.scale.z = f ? fCollarZScale : mCollarZScale;
    const mTrim = mkMesh(gCyl(0.335, 0.355, 0.028, 6), tr, 0, 0.868, f ? fCollarZ : mCollarZ, bd, te, METAL_GOLD);
    mTrim.rotation.y = Math.PI / 6;
    mTrim.scale.z = f ? fCollarZScale : mCollarZScale;
    mkMesh(gTaperedBox(f ? 0.36 : 0.4, 0.032, f ? 0.4 : 0.44, 0.028, 0.34), lin, 0, -0.17, 0, pv, 0, CLOTH_OPTS);
    mkMesh(gTaperedBox(f ? 0.4 : 0.44, 0.042, f ? 0.4 : 0.44, 0.04, 0.04), tr, 0, -0.34, 0, pv, te, METAL_GOLD);
    mkMesh(gOcta(0.058, 0), tr, 0, -0.16, -0.025, pv, te, METAL_GOLD).scale.set(1.1, 1.1, 0.4);
    mkMesh(gOcta(f ? 0.028 : 0.038, 0), theme.gem, 0, broochY, f ? 0.102 : 0.156, bd, dimColor(theme.gem), { tex: 'none', roughness: 0.2 });
    bd.userData.cp = pv;
    return pv;
  }

  if (capeStyle === 'swallowtail') {
    // สายกระบี่ (ln=0): Sleek split swallowtail duelist cloak + diagonal sword scabbard on back
    const wTop = f ? 0.32 : 0.36;
    const dCol = mkMesh(gCyl(0.2, 0.29, 0.042, 6), lin, 0, 0.902, f ? fCollarZ : mCollarZ, bd, 0, CLOTH_OPTS);
    dCol.rotation.y = Math.PI / 6;
    dCol.scale.z = f ? fCollarZScale : mCollarZScale;
    mkMesh(gTaperedBox(wTop + 0.04, 0.04, wTop + 0.02, 0.038, 0.04), tr, 0, 0, 0, pv, te, trimOpts);
    for (const s of [-1, 1]) {
      const wing = mkMesh(gTaperedBox(0.15, 0.024, 0.075, 0.02, 0.62), o, s * 0.12, -0.31, 0, pv, 0, CLOTH_OPTS);
      wing.rotation.z = s * 0.12;
      const tip = mkMesh(gCone(0.052, 0.16, 4), tr, s * 0.16, -0.66, 0, pv, te, trimOpts);
      tip.rotation.x = Math.PI;
      tip.rotation.z = s * 0.12;
    }
    // Ornate Sword Scabbard strapped diagonally across upper back
    const scabbard = grp(pv, 0, -0.14, -0.036);
    scabbard.rotation.z = -0.62;
    mkMesh(gTaperedBox(0.056, 0.028, 0.064, 0.03, 0.78), 0x1b1e28, 0, 0, 0, scabbard, 0, METAL_STEEL);
    mkMesh(gCyl(0.038, 0.038, 0.06, 6), tr, 0, 0.36, 0, scabbard, te, METAL_GOLD);
    mkMesh(gCyl(0.02, 0.02, 0.14, 5), 0x4a2f1a, 0, 0.45, 0, scabbard, 0, CLOTH_OPTS);
    mkMesh(gOcta(0.03, 0), 0xff4048, 0, 0.53, 0, scabbard, 0xaa1020, { tex: 'none' });
    mkMesh(gTaperedBox(0.018, 0.018, 0.032, 0.02, 0.15), 0xd82838, 0.03, 0.34, 0, scabbard, 0, CLOTH_OPTS).rotation.z = 0.25;
    mkMesh(gOcta(f ? 0.026 : 0.034, 0), 0xff5a5a, 0, broochY, f ? 0.098 : 0.15, bd, 0xb01020, { tex: 'none', roughness: 0.18 });
    bd.userData.cp = pv;
    return pv;
  }

  if (capeStyle === 'tactician') {
    // สายค่ายกล (ln=4): Structured strategist cloak + arrow quiver + rotating Bagua compass halo
    const wTop = f ? 0.36 : 0.4;
    const wMid = f ? 0.46 : 0.5;
    const dCol = mkMesh(gCyl(0.2, 0.3, 0.046, 6), lin, 0, 0.902, f ? fCollarZ : mCollarZ, bd, 0, CLOTH_OPTS);
    dCol.rotation.y = Math.PI / 6;
    dCol.scale.z = f ? fCollarZScale : mCollarZScale;
    mkMesh(gTaperedBox(wTop, 0.026, wMid, 0.024, 0.54), lin, 0, -0.27, 0, pv, 0, CLOTH_OPTS);
    mkMesh(gTaperedBox(wMid + 0.02, 0.036, wMid + 0.04, 0.036, 0.038), tr, 0, -0.54, 0, pv, te, METAL_GOLD);
    // Quiver with 4 feathered spirit arrows slung at right back shoulder
    const quiv = grp(pv, 0.13, -0.1, -0.04);
    quiv.rotation.z = -0.35;
    mkMesh(gCyl(0.05, 0.038, 0.32, 6), 0x4e2d18, 0, 0, 0, quiv, 0, CLOTH_OPTS);
    mkMesh(gCyl(0.055, 0.052, 0.03, 6), tr, 0, 0.14, 0, quiv, te, METAL_GOLD);
    for (let k = -1; k <= 1; k++) {
      mkMesh(gCyl(0.007, 0.007, 0.14, 4), 0xd8b878, k * 0.02, 0.2, 0, quiv, 0, CLOTH_OPTS);
      mkMesh(gCone(0.018, 0.04, 3), 0xffe066, k * 0.02, 0.27, 0, quiv, 0xaa7000, METAL_GOLD);
    }
    // Floating Golden Bagua Array Halo behind back
    const bagua = mkMesh(gTorus(0.19, 0.014, 4, 6), 0xffd23a, -0.02, 0.08, -0.08, pv, 0x886200, METAL_GOLD);
    bagua.rotation.x = 0.1;
    for (let k = 0; k < 4; k++) {
      const ang = (k * Math.PI) / 2 + Math.PI / 4;
      mkMesh(gOcta(0.024, 0), 0x6ceeff, -0.02 + Math.cos(ang) * 0.19, 0.08 + Math.sin(ang) * 0.19, -0.08, pv, 0x20a8e0, { tex: 'none' });
    }
    mkMesh(gOcta(f ? 0.026 : 0.034, 0), 0xffcf48, 0, broochY, f ? 0.098 : 0.15, bd, 0xaa7700, { tex: 'none', roughness: 0.18 });
    bd.userData.cp = pv;
    return pv;
  }

  if (capeStyle === 'colossus') {
    // สายดาบยักษ์ (ln=6): Forged heavy war-cape + riveted shoulder yoke + massive diagonal greatsword back-sheath
    const col = mkMesh(gCyl(0.24, 0.36, 0.08, 6), lin, 0, 0.905, f ? fCollarZ : mCollarZ, bd, 0, METAL_STEEL);
    col.rotation.y = Math.PI / 6;
    col.scale.z = f ? fCollarZScale : 0.6;
    const colTrim = mkMesh(gCyl(0.35, 0.37, 0.028, 6), tr, 0, 0.872, f ? fCollarZ : mCollarZ, bd, te, METAL_GOLD);
    colTrim.rotation.y = Math.PI / 6;
    colTrim.scale.z = f ? fCollarZScale : 0.6;
    // Split ragged heavy war-cape behind armored torso
    mkMesh(gTaperedBox(f ? 0.42 : 0.45, 0.032, f ? 0.48 : 0.52, 0.026, 0.44), o, 0, -0.22, 0.01, pv, 0, CLOTH_OPTS);
    mkMesh(gTaperedBox(f ? 0.46 : 0.5, 0.038, f ? 0.48 : 0.52, 0.036, 0.04), tr, 0, -0.44, 0.01, pv, te, METAL_GOLD);
    // Riveted spine armor plate & twin forge ember cores
    mkMesh(gTaperedBox(0.18, 0.042, 0.22, 0.036, 0.26), lin, 0, -0.14, -0.028, pv, 0, METAL_STEEL);
    for (const s of [-1, 1]) {
      const spike = mkMesh(gCone(0.036, 0.11, 4), tr, s * (f ? 0.175 : 0.185), 0.92, -0.06, bd, te, METAL_GOLD);
      spike.rotation.z = -s * 0.62;
      spike.rotation.x = -0.3;
    }
    // Massive diagonal iron-gold greatsword harness/sheath
    const sheath = grp(pv, -0.02, -0.12, -0.068);
    sheath.rotation.z = -0.58;
    mkMesh(gTaperedBox(0.115, 0.036, 0.145, 0.04, 0.74), lin, 0, 0, 0, sheath, 0, METAL_STEEL);
    mkMesh(gTaperedBox(0.032, 0.044, 0.042, 0.046, 0.72), theme.gem, 0, 0, -0.008, sheath, dimColor(theme.gem), { tex: 'none', roughness: 0.18 });
    mkMesh(gTaperedBox(0.24, 0.056, 0.22, 0.048, 0.062), tr, 0, 0.36, 0, sheath, te, METAL_GOLD);
    mkMesh(gCyl(0.026, 0.028, 0.18, 6), theme.sash, 0, 0.46, 0, sheath, 0, CLOTH_OPTS);
    mkMesh(gOcta(0.04, 0), theme.gem, 0, 0.56, 0, sheath, dimColor(theme.gem), { tex: 'none', roughness: 0.16 });
    // Front iron-gold clasp
    mkMesh(gOcta(f ? 0.028 : 0.038, 0), theme.gem, 0, broochY, f ? 0.104 : 0.158, bd, dimColor(theme.gem), { tex: 'none', roughness: 0.18 });
    bd.userData.cp = pv;
    return pv;
  }

  if (capeStyle === 'lancer') {
    // สายทวน (ln=7): Regal cavalry cloak + tall upright Sky War-Banner (`ธงทัพ`) + silver guard collar
    const col = mkMesh(gCyl(0.195, 0.285, 0.056, 6), lin, 0, 0.908, f ? fCollarZ : mCollarZ, bd, 0, METAL_STEEL);
    col.rotation.y = Math.PI / 6;
    col.scale.z = f ? fCollarZScale : mCollarZScale;
    const colTrim = mkMesh(gCyl(0.282, 0.295, 0.022, 6), tr, 0, 0.882, f ? fCollarZ : mCollarZ, bd, te, METAL_STEEL);
    colTrim.rotation.y = Math.PI / 6;
    colTrim.scale.z = f ? fCollarZScale : mCollarZScale;
    // Sleek layered lance-cavalry cape panels
    const wTop = f ? 0.3 : 0.34;
    mkMesh(gTaperedBox(wTop, 0.022, wTop + 0.14, 0.02, 0.56), o, 0, -0.28, 0.012, pv, 0, CLOTH_OPTS);
    mkMesh(gTaperedBox(wTop * 0.58, 0.016, (wTop + 0.12) * 0.62, 0.016, 0.52), lin, 0, -0.27, -0.002, pv, 0, CLOTH_OPTS);
    mkMesh(gTaperedBox(wTop + 0.16, 0.026, wTop + 0.18, 0.026, 0.032), tr, 0, -0.56, 0.012, pv, te, METAL_STEEL);
    // Upright Sky-Lancer War Pennant Banner behind right shoulder
    const pole = grp(pv, 0.14, -0.08, -0.058);
    pole.rotation.z = -0.08;
    mkMesh(gCyl(0.012, 0.014, 0.82, 6), tr, 0, 0.34, 0, pole, te, METAL_STEEL);
    mkMesh(gCone(0.03, 0.11, 4), theme.gem, 0, 0.78, 0, pole, dimColor(theme.gem), { tex: 'none', roughness: 0.16 });
    const flag = mkMesh(gTaperedBox(0.22, 0.014, 0.14, 0.012, 0.42), o, -0.11, 0.48, 0, pole, 0, CLOTH_OPTS);
    flag.rotation.z = 0.04;
    mkMesh(gTaperedBox(0.18, 0.018, 0.18, 0.016, 0.028), tr, -0.1, 0.69, 0, pole, te, METAL_GOLD);
    mkMesh(gOcta(0.034, 0), theme.gem, -0.11, 0.5, -0.012, pole, dimColor(theme.gem), { tex: 'none', roughness: 0.16 });
    mkMesh(gCone(0.046, 0.13, 4), tr, -0.11, 0.22, 0, pole, te, METAL_GOLD).rotation.x = Math.PI;
    // Front spear-crest brooch
    mkMesh(gOcta(f ? 0.026 : 0.034, 0), theme.gem, 0, broochY, f ? 0.098 : 0.154, bd, dimColor(theme.gem), { tex: 'none', roughness: 0.16 });
    bd.userData.cp = pv;
    return pv;
  }

  if (capeStyle === 'gunner') {
    // สายปืนกล (ln=8): Short tactical ranger half-cape + twin brass ammo drums & steam exhaust vents
    const col = mkMesh(gCyl(0.2, 0.295, 0.052, 6), lin, 0, 0.902, f ? fCollarZ : mCollarZ, bd, 0, CLOTH_OPTS);
    col.rotation.y = Math.PI / 6;
    col.scale.z = f ? fCollarZScale : mCollarZScale;
    // Crisp asymmetrical short half-cape
    const halfCape = mkMesh(gTaperedBox(f ? 0.24 : 0.26, 0.02, f ? 0.3 : 0.34, 0.018, 0.42), o, -0.07, -0.21, 0.014, pv, 0, CLOTH_OPTS);
    halfCape.rotation.z = -0.12;
    mkMesh(gTaperedBox(f ? 0.31 : 0.35, 0.026, f ? 0.32 : 0.36, 0.026, 0.032), tr, -0.095, -0.42, 0.014, pv, te, METAL_GOLD).rotation.z = -0.12;
    // Mechanical ammo pack housing
    mkMesh(gTaperedBox(0.26, 0.11, 0.24, 0.1, 0.24), lin, 0.02, -0.12, -0.068, pv, 0, METAL_STEEL);
    mkMesh(gTaperedBox(0.27, 0.12, 0.25, 0.11, 0.032), tr, 0.02, -0.01, -0.068, pv, te, METAL_GOLD);
    // Twin brass rotary ammo drums flanking the pack
    for (const s of [-1, 1]) {
      const drum = mkMesh(gCyl(0.062, 0.062, 0.088, 8), tr, 0.02 + s * 0.145, -0.13, -0.072, pv, te, METAL_GOLD);
      drum.rotation.z = Math.PI / 2;
      mkMesh(gCyl(0.03, 0.03, 0.104, 6), theme.gem, 0.02 + s * 0.145, -0.13, -0.072, pv, dimColor(theme.gem), { tex: 'none', roughness: 0.16 }).rotation.z = Math.PI / 2;
      // Short copper vent pipe rising neatly above pack
      const vent = mkMesh(gCyl(0.018, 0.022, 0.15, 6), tr, 0.02 + s * 0.08, 0.07, -0.085, pv, te, METAL_GOLD);
      vent.rotation.x = -0.22;
    }
    mkMesh(gOcta(f ? 0.026 : 0.034, 0), theme.gem, 0, broochY, f ? 0.098 : 0.152, bd, dimColor(theme.gem), { tex: 'none', roughness: 0.18 });
    bd.userData.cp = pv;
    return pv;
  }

  if (capeStyle === 'daoist') {
    // สายนักพรต (ln=9): Flowing ceremonial stole + floating Yin-Yang Talisman Wheel (`วงแหวนยันต์`) + hanging talismans
    const wTop = f ? 0.34 : 0.38;
    const col = mkMesh(gCyl(0.22, 0.32, 0.068, 6), lin, 0, 0.908, f ? fCollarZ : mCollarZ, bd, 0, CLOTH_OPTS);
    col.rotation.y = Math.PI / 6;
    col.scale.z = f ? fCollarZScale : mCollarZScale;
    const colRim = mkMesh(gCyl(0.312, 0.33, 0.022, 6), tr, 0, 0.878, f ? fCollarZ : mCollarZ, bd, te, METAL_GOLD);
    colRim.rotation.y = Math.PI / 6;
    colRim.scale.z = f ? fCollarZScale : mCollarZScale;
    // Layered ceremonial outer stole
    mkMesh(gTaperedBox(wTop, 0.024, wTop + 0.16, 0.022, 0.56), o, 0, -0.28, 0.01, pv, 0, CLOTH_OPTS);
    mkMesh(gTaperedBox(wTop * 0.56, 0.028, (wTop + 0.14) * 0.62, 0.026, 0.58), theme.inner, 0, -0.29, 0.002, pv, 0, CLOTH_OPTS);
    mkMesh(gTaperedBox(wTop + 0.18, 0.032, wTop + 0.2, 0.032, 0.032), tr, 0, -0.56, 0.01, pv, te, METAL_GOLD);
    // Floating sacred Yin-Yang talisman wheel behind upper back
    const wheel = grp(pv, 0, 0.14, -0.088);
    mkMesh(gTorus(0.225, 0.016, 4, 8), tr, 0, 0, 0, wheel, te, METAL_GOLD);
    mkMesh(gTorus(0.165, 0.01, 4, 8), theme.gem, 0, 0, 0, wheel, dimColor(theme.gem), { tex: 'none', roughness: 0.16 });
    // Yin-Yang dual core halves
    mkMesh(gCyl(0.068, 0.068, 0.018, 8), theme.inner, 0, 0.028, 0, wheel, 0, CLOTH_OPTS).rotation.x = Math.PI / 2;
    mkMesh(gCyl(0.068, 0.068, 0.018, 8), lin, 0, -0.028, -0.004, wheel, 0, CLOTH_OPTS).rotation.x = Math.PI / 2;
    // 4 crisp golden paper talisman strips hovering at cardinal diagonals
    for (let k = 0; k < 4; k++) {
      const ang = (k * Math.PI) / 2 + Math.PI / 4;
      const tal = mkMesh(
        gTaperedBox(0.044, 0.01, 0.044, 0.01, 0.135),
        0xffe88c,
        Math.cos(ang) * 0.265,
        Math.sin(ang) * 0.265,
        -0.01,
        wheel,
        0x6a4400,
        CLOTH_OPTS
      );
      tal.rotation.z = ang - Math.PI / 2;
      mkMesh(gTaperedBox(0.018, 0.014, 0.018, 0.014, 0.07), theme.gem, Math.cos(ang) * 0.265, Math.sin(ang) * 0.265, -0.016, wheel, dimColor(theme.gem), { tex: 'none' }).rotation.z = ang - Math.PI / 2;
    }
    mkMesh(gOcta(f ? 0.026 : 0.034, 0), theme.gem, 0, broochY, f ? 0.098 : 0.154, bd, dimColor(theme.gem), { tex: 'none', roughness: 0.16 });
    bd.userData.cp = pv;
    return pv;
  }

  if (capeStyle === 'brawler') {
    // สายหมัดปราณ (ln=10): Oversized Qi Prayer-Bead Ring (`ลูกประคำปราณ`) + twin blazing martial wind-sashes
    const neckWrap = mkMesh(gCyl(0.18, 0.245, 0.048, 6), lin, 0, 0.908, f ? fCollarZ : mCollarZ, bd, 0, CLOTH_OPTS);
    neckWrap.rotation.y = Math.PI / 6;
    neckWrap.scale.z = f ? fCollarZScale : mCollarZScale;
    // Giant martial prayer beads arcing cleanly across chest & shoulders
    for (let k = 0; k < 10; k++) {
      const ang = (k / 10) * Math.PI * 2;
      const bx = Math.cos(ang) * (f ? 0.2 : 0.205);
      const by = (f ? 0.855 : 0.84) + Math.sin(ang) * (f ? 0.095 : 0.105);
      const bz = (f ? -0.032 : -0.022) + Math.sin(ang) * (f ? -0.12 : -0.128);
      const beadCol = k % 2 === 0 ? tr : theme.gem;
      mkMesh(gOcta(f ? 0.03 : 0.033, 0), beadCol, bx, by, bz, bd, dimColor(beadCol), k % 2 === 0 ? METAL_GOLD : { tex: 'none', roughness: 0.2 });
    }
    // Dynamic twin crimson/accent wind-sashes trailing from back collar
    for (const s of [-1, 1]) {
      const sashRib = mkMesh(gTaperedBox(0.088, 0.02, 0.13, 0.016, 0.48), o, s * 0.095, -0.22, -0.01, pv, 0, CLOTH_OPTS);
      sashRib.rotation.z = s * 0.26;
      sashRib.rotation.x = 0.16;
      const ribEnd = mkMesh(gCone(0.056, 0.15, 4), tr, s * 0.165, -0.5, 0.032, pv, te, METAL_GOLD);
      ribEnd.rotation.x = Math.PI + 0.16;
      ribEnd.rotation.z = s * 0.26;
    }
    // Floating Qi core emblem between twin sashes
    mkMesh(gOcta(0.056, 0), theme.gem, 0, -0.1, -0.068, pv, dimColor(theme.gem), { tex: 'none', roughness: 0.14 });
    bd.userData.cp = pv;
    return pv;
  }

  if (capeStyle === 'shadow') {
    // สายเงา (ln=11): Billowing stealth ninja scarf + criss-crossed twin shadow dagger sheaths + crescent moon halo
    const scarfCol = mkMesh(gCyl(0.205, 0.265, 0.082, 6), lin, 0, 0.926, f ? fCollarZ : mCollarZ, bd, 0, CLOTH_OPTS);
    scarfCol.rotation.y = Math.PI / 6;
    scarfCol.scale.z = f ? fCollarZScale : 0.62;
    const scarfTrim = mkMesh(gCyl(0.258, 0.272, 0.022, 6), tr, 0, 0.892, f ? fCollarZ : mCollarZ, bd, te, { tex: 'none', roughness: 0.3 });
    scarfTrim.rotation.y = Math.PI / 6;
    scarfTrim.scale.z = f ? fCollarZScale : 0.62;
    // Split twin sharp ninja scarf tails sweeping backwards asymmetrically
    const tailL = mkMesh(gTaperedBox(0.115, 0.018, 0.155, 0.014, 0.62), lin, -0.085, -0.28, -0.025, pv, 0, CLOTH_OPTS);
    tailL.rotation.z = -0.22;
    tailL.rotation.x = 0.22;
    const tailR = mkMesh(gTaperedBox(0.088, 0.016, 0.125, 0.012, 0.44), o, 0.1, -0.2, -0.015, pv, 0, CLOTH_OPTS);
    tailR.rotation.z = 0.28;
    tailR.rotation.x = 0.14;
    mkMesh(gTaperedBox(0.14, 0.02, 0.155, 0.016, 0.03), tr, -0.155, -0.58, 0.045, pv, te, { tex: 'none', roughness: 0.24 }).rotation.z = -0.22;
    // Criss-crossed Twin Dark Dagger Sheaths on lower back (`มีดคู่ไขว้`)
    for (const s of [-1, 1]) {
      const dg = grp(pv, s * 0.02, -0.24, -0.046);
      dg.rotation.z = s * 0.92;
      mkMesh(gTaperedBox(0.04, 0.02, 0.046, 0.022, 0.42), 0x161220, 0, 0, 0, dg, 0, METAL_STEEL);
      mkMesh(gTaperedBox(0.082, 0.026, 0.072, 0.024, 0.032), tr, 0, 0.21, 0, dg, te, METAL_STEEL);
      mkMesh(gCyl(0.015, 0.016, 0.11, 5), theme.sash, 0, 0.275, 0, dg, 0, CLOTH_OPTS);
      mkMesh(gOcta(0.022, 0), theme.gem, 0, 0.34, 0, dg, dimColor(theme.gem), { tex: 'none', roughness: 0.16 });
    }
    // Subtle Crescent Eclipse shadow arc floating behind collar
    const arc = mkMesh(gTorus(0.185, 0.012, 4, 8), tr, 0, 0.12, -0.075, pv, te, { tex: 'none', roughness: 0.2 });
    arc.rotation.z = Math.PI * 0.25;
    arc.scale.set(1, 0.85, 0.5);
    mkMesh(gOcta(f ? 0.024 : 0.028, 0), theme.gem, 0, broochY, f ? 0.098 : 0.152, bd, dimColor(theme.gem), { tex: 'none', roughness: 0.16 });
    bd.userData.cp = pv;
    return pv;
  }

  if (capeStyle === 'titan') {
    // สายยักษ์มรกต (ln=12): Emerald Titan jagged crystal shoulder plates + power core halo on back
    const tNeck = mkMesh(gCyl(0.21, 0.28, 0.085, 6), lin, 0, 0.918, f ? fCollarZ : mCollarZ, bd, 0, CLOTH_OPTS);
    tNeck.rotation.y = Math.PI / 6;
    tNeck.scale.z = f ? fCollarZScale : 0.68;
    for (const s of [-1, 1]) {
      const shPad = mkMesh(gTaperedBox(0.12, 0.095, 0.15, 0.085, 0.09), o, s * 0.23, 0.91, -0.01, bd, te, DARK_IRON);
      shPad.rotation.z = -s * 0.28;
      mkMesh(gOcta(0.042, 0), theme.gem, s * 0.25, 0.945, 0.01, bd, dimColor(theme.gem), SPIRIT_GEM);
      const tail = mkMesh(gTaperedBox(0.085, 0.02, 0.12, 0.016, 0.44), lin, s * 0.095, -0.22, -0.02, pv, 0, CLOTH_OPTS);
      tail.rotation.z = s * 0.22;
      tail.rotation.x = 0.14;
    }
    const coreRing = mkMesh(gTorus(0.14, 0.016, 4, 10), tr, 0, -0.04, -0.078, pv, te, SPIRIT_GEM);
    coreRing.rotation.x = 0.08;
    mkMesh(gOcta(0.068, 0), theme.gem, 0, -0.04, -0.078, pv, dimColor(theme.gem), SPIRIT_GEM);
    bd.userData.cp = pv;
    return pv;
  }

  // 'sorcerer' (ln=2 สายธาตุ & Master): Flowing cosmic archmage cloak + floating elemental crystal halo
  const wTop = f ? 0.38 : 0.42;
  const wMid = f ? 0.5 : 0.54;
  const wBot = f ? 0.6 : 0.64;
  const L = isMaster ? 0.44 : 0.36;

  mkMesh(gTaperedBox(wTop, 0.026, wMid, 0.026, 0.34), o, 0, -0.17, 0, pv, 0, CLOTH_OPTS);
  mkMesh(gTaperedBox(wTop * 0.82, 0.012, wMid * 0.84, 0.012, 0.3), lin, 0, -0.17, 0.018, pv, 0, CLOTH_OPTS);
  for (const s of [-1, 1]) {
    const rail = mkMesh(gTaperedBox(0.026, 0.034, 0.03, 0.034, 0.34), tr, s * ((wTop + wMid) * 0.25), -0.17, 0, pv, te, trimOpts);
    rail.rotation.z = s * 0.16;
  }
  mkMesh(gTaperedBox(wTop + 0.04, 0.042, wTop + 0.02, 0.04, 0.04), tr, 0, 0, 0, pv, te, trimOpts);

  const p2 = grp(pv, 0, -0.34, 0);
  p2.rotation.x = 0.14;
  mkMesh(gTaperedBox(wMid, 0.026, wBot, 0.024, L), o, 0, -L / 2, 0, p2, 0, CLOTH_OPTS);
  mkMesh(gTaperedBox(wMid * 0.84, 0.012, wBot * 0.86, 0.012, L - 0.04), lin, 0, -L / 2, 0.018, p2, 0, CLOTH_OPTS);
  for (const s of [-1, 1]) {
    const rail2 = mkMesh(gTaperedBox(0.028, 0.034, 0.032, 0.034, L), tr, s * ((wMid + wBot) * 0.25), -L / 2, 0, p2, te, trimOpts);
    rail2.rotation.z = s * 0.14;
  }
  mkMesh(gTaperedBox(wBot + 0.02, 0.038, wBot + 0.03, 0.038, 0.036), tr, 0, -L, 0, p2, te, trimOpts);

  if (isMaster) {
    const e = mkMesh(gOcta(0.075, 0), tr, 0, -0.2, -0.022, pv, te, METAL_GOLD);
    e.scale.set(1, 1.2, 0.32);
    const mCol = mkMesh(gCyl(0.24, 0.34, 0.04, 6), 0xf6f0de, 0, 0.901, f ? fCollarZ : -0.015, bd, 0, CLOTH_OPTS);
    mCol.rotation.y = Math.PI / 6;
    mCol.scale.z = f ? fCollarZScale : 0.68;
    const mTrim = mkMesh(gCyl(0.335, 0.355, 0.024, 6), tr, 0, 0.875, f ? fCollarZ : -0.015, bd, te, METAL_GOLD);
    mTrim.rotation.y = Math.PI / 6;
    mTrim.scale.z = f ? fCollarZScale : 0.68;
    for (const s of [-1, 1]) {
      mkMesh(gOcta(0.044, 0), tr, s * 0.22, -L - 0.06, 0, p2, te, METAL_GOLD);
    }
  } else {
    // High upturned hexagonal archmage collar + cosmic back ring + 3 orbiting elemental crystals
    const dCol = mkMesh(gCyl(0.24, 0.275, 0.085, 6), lin, 0, 0.918, f ? fCollarZ : mCollarZ, bd, 0x181040, CLOTH_OPTS);
    dCol.rotation.y = Math.PI / 6;
    dCol.scale.z = f ? fCollarZScale : 0.56;
    const elemHalo = mkMesh(gTorus(0.24, 0.012, 4, 6), 0x70e4ff, 0, 0.09, -0.07, pv, 0x2090e0, { tex: 'none' });
    elemHalo.rotation.x = 0.08;
    const elemCrystals: [number, number, number, number][] = [
      [0, 0.33, 0xff6b2e, 0xd83008],     // Fire apex
      [-0.22, -0.02, 0x4ee8ff, 0x10a0e0], // Lightning left
      [0.22, -0.02, 0xc07cff, 0x7028d8],  // Arcane/Frost right
    ];
    for (const [cx, cy, cHex, eHex] of elemCrystals) {
      mkMesh(gOcta(0.042, 0), cHex, cx, cy, -0.07, pv, eHex, { tex: 'none', roughness: 0.14 });
    }
    const e = mkMesh(gOcta(0.062, 0), tr, 0, -0.2, -0.022, pv, te, trimOpts);
    e.scale.set(1, 1.25, 0.32);
  }

  mkMesh(
    gOcta(f ? 0.028 : 0.036, 0),
    isMaster ? 0xffd23a : 0x7ee8ff,
    0,
    broochY,
    f ? 0.098 : 0.15,
    bd,
    isMaster ? 0xaa7700 : 0x2080a0,
    { tex: 'none', roughness: 0.18, metalness: 0.3 }
  );
  if (!f) {
    for (const s of [-1, 1]) {
      mkMesh(gOcta(0.02, 0), tr, s * 0.145, 0.914, 0.145, bd, te, trimOpts);
    }
  }
  bd.userData.cp = pv;
  return pv;
}

interface WeaponBuildCtx {
  sw: THREE.Group;
  wc: number;
  em: number;
  ln: number;
  isLeft?: boolean;
}

const DUAL_HAND_WEAPON_STYLES = new Set([
  'fist_titan',
  'fist_jade_crag',
  'gauntlet_gamma',
  'knuckle_dragon_titan',
]);

export interface WeaponEmitPoints {
  guard: [number, number, number];
  mid: [number, number, number];
  tip: [number, number, number];
  cast: [number, number, number];
  alt?: [number, number, number];
  altL?: [number, number, number];
}

interface WeaponBuilderEntry {
  build: (ctx: WeaponBuildCtx) => void;
  auraPos: [number, number, number];
  emit: WeaponEmitPoints;
}

const DEFAULT_STYLE_BY_LN: Record<number, string> = {
  0: 'sword_classic',
  1: 'shield_xianxia',
  2: 'staff_lotus',
  3: 'gourd_jade',
  4: 'bow_runic',
  5: 'launcher_rust',
  6: 'greatsword_colossus',
  7: 'spear_azure',
  8: 'cannon_repeater',
  9: 'whisk_daoist',
  10: 'claw_tiger',
  11: 'dagger_shadow',
  12: 'fist_titan',
};

/**
 * Modular 3D Weapon Registry keyed by `style` (matches WEAPON_CATALOG in gear.ts).
 * To add a new weapon 3D model, simply add a new entry here.
 */
const WEAPON_BUILDERS: Record<string, WeaponBuilderEntry> = {
  // --- Swords (0) ---
  sword_classic: {
    auraPos: [0, 0.88, 0],
    emit: { guard: [0, 0.08, 0.02], mid: [0, 0.52, 0], tip: [0, 1.07, 0], cast: [0, 0.88, 0] },
    build: ({ sw, wc, em }) => {
      // Double-edged Immortal Jian with spirit-jade fuller, swept dragon-wing guard & silk tassel
      mkMesh(gTaperedBox(0.068, 0.02, 0.088, 0.028, 0.86), 0xedf6ff, 0, 0.51, 0, sw, em, METAL_STEEL);
      mkMesh(gTaperedBox(0.022, 0.032, 0.032, 0.038, 0.78), wc, 0, 0.48, 0, sw, em, SPIRIT_GEM);
      mkMesh(gTaperedBox(0.008, 0.036, 0.012, 0.04, 0.72), 0xffd23a, 0, 0.47, 0, sw, 0x664400, METAL_GOLD);
      mkMesh(gCone(0.056, 0.18, 4), 0xf6fbff, 0, 1.01, 0, sw, em, METAL_STEEL);
      // Swept gilded wing crossguard + glowing spirit core
      mkMesh(gTaperedBox(0.29, 0.072, 0.22, 0.06, 0.052), 0xe6bf54, 0, 0.065, 0, sw, 0x664400, METAL_GOLD);
      mkMesh(gTaperedBox(0.14, 0.08, 0.11, 0.074, 0.044), 0xfff0a0, 0, 0.095, 0, sw, 0x805a00, METAL_GOLD);
      for (const s of [-1, 1]) {
        const wing = mkMesh(gCone(0.028, 0.09, 4), 0xffd444, s * 0.165, 0.095, 0, sw, 0x664400, METAL_GOLD);
        wing.rotation.z = -s * 0.75;
        mkMesh(gOcta(0.018, 0), wc, s * 0.12, 0.07, 0.032, sw, em, SPIRIT_GEM);
      }
      mkMesh(gOcta(0.044, 0), wc, 0, 0.07, 0.04, sw, em, SPIRIT_GEM);
      // Corded grip, lotus collar, pommel & flowing crimson-gold tassel
      mkMesh(gCyl(0.025, 0.027, 0.16, 6), 0x3b2416, 0, -0.04, 0, sw, 0, CLOTH_OPTS);
      for (const gy of [-0.07, -0.01]) {
        mkMesh(gTorus(0.026, 0.006, 4, 8), 0xffcf48, 0, gy, 0, sw, 0x664400, METAL_GOLD).rotation.x = Math.PI / 2;
      }
      mkMesh(gOcta(0.036, 0), 0xffd23a, 0, -0.12, 0, sw, 0x664400, METAL_GOLD);
      mkMesh(gTaperedBox(0.022, 0.022, 0.04, 0.032, 0.16), 0xd42c44, 0, -0.2, 0, sw, 0x4a0c14, CLOTH_OPTS);
    },
  },
  lightsaber_jade: {
    auraPos: [0, 0.86, 0],
    emit: { guard: [0, 0.15, 0], mid: [0, 0.59, 0], tip: [0, 1.03, 0], cast: [0, 0.86, 0] },
    build: ({ sw, wc, em }) => {
      // Sculpted Xianxia-Tech Rune Hilt + emitter shroud + dual-layer plasma sword blade
      mkMesh(gCyl(0.029, 0.032, 0.25, 8), 0x303844, 0, 0.01, 0, sw, 0, DARK_IRON);
      for (const gy of [-0.07, -0.01, 0.05]) {
        mkMesh(gCyl(0.035, 0.035, 0.018, 8), 0x161a20, 0, gy, 0, sw, 0, DARK_IRON);
      }
      mkMesh(gCyl(0.048, 0.035, 0.045, 8), 0xd4e0ec, 0, 0.145, 0, sw, 0x304050, METAL_STEEL);
      mkMesh(gTorus(0.054, 0.01, 4, 10), 0xffcf48, 0, 0.15, 0, sw, 0x664400, METAL_GOLD).rotation.x = Math.PI / 2;
      mkMesh(gBox(0.034, 0.06, 0.048), 0xffc848, 0, 0.03, 0.026, sw, 0x664400, METAL_GOLD);
      mkMesh(gOcta(0.024, 0), wc || 0x2de0ff, 0, -0.125, 0, sw, em || 0x20d4ff, SPIRIT_GEM);
      for (const s of [-1, 1]) {
        const claw = mkMesh(gTaperedBox(0.018, 0.026, 0.024, 0.03, 0.11), 0xe0eaf4, s * 0.048, 0.19, 0, sw, 0x283848, METAL_STEEL);
        claw.rotation.z = -s * 0.18;
      }
      const bladeCol = wc || 0x2de0ff;
      const bladeEm = em || 0x20d4ff;
      mkMesh(gTaperedBox(0.024, 0.018, 0.032, 0.022, 0.84), 0xf6ffff, 0, 0.59, 0, sw, bladeCol, SPIRIT_GEM);
      mkMesh(gCone(0.02, 0.08, 4), 0xffffff, 0, 1.03, 0, sw, bladeCol, SPIRIT_GEM);
      const glow = mkMesh(gTaperedBox(0.048, 0.032, 0.062, 0.04, 0.88), bladeCol, 0, 0.59, 0, sw, bladeEm, {
        tex: 'none',
        transparent: true,
        opacity: 0.44,
        depthWrite: false,
        unique: true,
      });
      glow.castShadow = false;
    },
  },
  katana_crimson: {
    auraPos: [0.03, 0.9, 0],
    emit: { guard: [0, 0.1, 0], mid: [0.022, 0.58, 0], tip: [0.061, 0.96, 0], cast: [0.045, 0.86, 0] },
    build: ({ sw, wc, em }) => {
      const edgeCol = wc || 0xff3b52;
      const edgeEm = em || 0xd81830;
      // Braided dark tsuka grip + crimson diamond menuki + demon pommel
      mkMesh(gCyl(0.024, 0.026, 0.23, 6), 0x1e161c, 0, -0.03, 0, sw, 0, CLOTH_OPTS);
      for (const gy of [-0.08, -0.03, 0.02]) {
        mkMesh(gTorus(0.026, 0.006, 4, 8), 0xd82840, 0, gy, 0, sw, 0x5a0814, CLOTH_OPTS).rotation.x = Math.PI / 2;
      }
      mkMesh(gOcta(0.034, 0), edgeCol, 0, -0.155, 0, sw, edgeEm, SPIRIT_GEM);
      mkMesh(gTaperedBox(0.02, 0.02, 0.034, 0.03, 0.14), 0xb8182b, 0, -0.22, 0, sw, 0x4a0812, CLOTH_OPTS);
      // Ornate gilded octagonal tsuba guard + habaki collar
      mkMesh(gCyl(0.094, 0.094, 0.024, 8), 0x1a1822, 0, 0.09, 0, sw, 0, DARK_IRON);
      mkMesh(gTorus(0.092, 0.013, 4, 12), 0xffc948, 0, 0.09, 0, sw, 0x664400, METAL_GOLD).rotation.x = Math.PI / 2;
      mkMesh(gBox(0.052, 0.044, 0.036), 0xe6b438, 0, 0.118, 0, sw, 0x664400, METAL_GOLD);
      mkMesh(gOcta(0.03, 0), edgeCol, 0, 0.105, 0.075, sw, edgeEm, SPIRIT_GEM);
      // Curved sori katana blade built in three segments with glowing demon hamon edge
      const b1 = mkMesh(gTaperedBox(0.052, 0.019, 0.058, 0.021, 0.34), 0x242a34, 0.005, 0.26, 0, sw, 0x140810, METAL_STEEL);
      b1.rotation.z = -0.03;
      const b2 = mkMesh(gTaperedBox(0.046, 0.017, 0.052, 0.019, 0.34), 0x2e3644, 0.022, 0.58, 0, sw, 0x1a0812, METAL_STEEL);
      b2.rotation.z = -0.07;
      const tip = mkMesh(gTaperedBox(0.012, 0.012, 0.046, 0.016, 0.24), 0xdbe4ef, 0.049, 0.86, 0, sw, 0x3a2028, METAL_STEEL);
      tip.rotation.z = -0.12;
      const h1 = mkMesh(gTaperedBox(0.016, 0.012, 0.018, 0.014, 0.34), edgeCol, -0.016, 0.26, 0, sw, edgeEm, SPIRIT_GEM);
      h1.rotation.z = -0.03;
      const h2 = mkMesh(gTaperedBox(0.014, 0.012, 0.016, 0.012, 0.34), edgeCol, 0.002, 0.58, 0, sw, edgeEm, SPIRIT_GEM);
      h2.rotation.z = -0.07;
      const h3 = mkMesh(gTaperedBox(0.01, 0.01, 0.014, 0.01, 0.22), edgeCol, 0.032, 0.85, 0, sw, edgeEm, SPIRIT_GEM);
      h3.rotation.z = -0.12;
    },
  },
  sword_frost: {
    auraPos: [0, 0.92, 0],
    emit: { guard: [0, 0.09, 0], mid: [0, 0.53, 0], tip: [0, 1.09, 0], cast: [0, 0.92, 0] },
    build: ({ sw, wc, em }) => {
      const iceCol = wc || 0x5ed8ff;
      const iceEm = em || 0x2098e8;
      // Silver-frost grip, crystal pommel & six-point snowflake crossguard
      mkMesh(gCyl(0.024, 0.026, 0.19, 6), 0xcce2f2, 0, -0.03, 0, sw, 0x203c58, METAL_STEEL);
      mkMesh(gOcta(0.04, 0), 0x82eeff, 0, -0.145, 0, sw, 0x2498d8, SPIRIT_GEM);
      mkMesh(gOcta(0.058, 0), iceCol, 0, 0.09, 0, sw, iceEm, SPIRIT_GEM);
      for (let i = 0; i < 3; i++) {
        const rib = mkMesh(gTaperedBox(0.29, 0.032, 0.25, 0.032, 0.028), 0xe0f6ff, 0, 0.09, 0, sw, 0x3a6c94, METAL_STEEL);
        rib.rotation.z = (i * Math.PI) / 3;
      }
      // Faceted sapphire-ice crystal blade + inner silver core + frost mist aura
      mkMesh(gTaperedBox(0.052, 0.026, 0.084, 0.034, 0.84), iceCol, 0, 0.52, 0, sw, iceEm, {
        tex: 'none',
        roughness: 0.12,
        metalness: 0.3,
        unique: true,
      });
      mkMesh(gTaperedBox(0.018, 0.032, 0.024, 0.038, 0.76), 0xeefbff, 0, 0.5, 0, sw, 0x58c8ff, SPIRIT_GEM);
      mkMesh(gCone(0.046, 0.18, 4), 0xb8f6ff, 0, 1.02, 0, sw, 0x48c4ff, SPIRIT_GEM);
      const sheath = mkMesh(gTaperedBox(0.078, 0.038, 0.11, 0.048, 0.86), 0xb8f6ff, 0, 0.53, 0, sw, 0x60dcff, {
        tex: 'none',
        transparent: true,
        opacity: 0.34,
        depthWrite: false,
        unique: true,
      });
      sheath.castShadow = false;
    },
  },
  greatsword_dragon: {
    auraPos: [0, 0.94, 0],
    emit: { guard: [0, 0.11, 0.03], mid: [0, 0.56, 0], tip: [0, 1.17, 0], cast: [0, 0.94, 0] },
    build: ({ sw, wc, em }) => {
      const gemCol = wc || 0x46ff9c;
      const gemEm = em || 0x16a85c;
      // Heavy bronze-gold dragon hilt + massive dragon-tail pommel
      mkMesh(gCyl(0.029, 0.031, 0.23, 6), 0x4a2414, 0, -0.04, 0, sw, 0, CLOTH_OPTS);
      mkMesh(gOcta(0.048, 0), 0xffcb3c, 0, -0.175, 0, sw, 0x664400, METAL_GOLD);
      // Sweeping dragon-wing crossguard with serrated fangs
      mkMesh(gTaperedBox(0.34, 0.076, 0.24, 0.06, 0.06), 0xe6b438, 0, 0.09, 0, sw, 0x664400, METAL_GOLD);
      for (const s of [-1, 1]) {
        const wing = mkMesh(gTaperedBox(0.044, 0.05, 0.072, 0.056, 0.19), 0xffd23a, s * 0.175, 0.165, 0, sw, 0x664400, METAL_GOLD);
        wing.rotation.z = -s * 0.52;
        mkMesh(gCone(0.03, 0.1, 4), 0xffe478, s * 0.23, 0.25, 0, sw, 0x664400, METAL_GOLD).rotation.z = -s * 0.35;
      }
      mkMesh(gOcta(0.054, 0), gemCol, 0, 0.1, 0.046, sw, gemEm, SPIRIT_GEM);
      // Broad dark-steel greatsword blade + stepped golden spine + silver cutting edge
      mkMesh(gTaperedBox(0.114, 0.03, 0.15, 0.038, 0.88), 0x353c48, 0, 0.54, 0, sw, 0x181c22, METAL_STEEL);
      mkMesh(gTaperedBox(0.128, 0.014, 0.166, 0.018, 0.84), 0xc8d4e4, 0, 0.53, 0, sw, 0x262e3a, METAL_STEEL);
      mkMesh(gTaperedBox(0.042, 0.038, 0.058, 0.046, 0.78), 0xffc638, 0, 0.5, 0, sw, 0x664400, METAL_GOLD);
      mkMesh(gTaperedBox(0.016, 0.042, 0.022, 0.048, 0.66), gemCol, 0, 0.48, 0, sw, gemEm, SPIRIT_GEM);
      mkMesh(gCone(0.092, 0.22, 4), 0xdce4f0, 0, 1.07, 0, sw, 0x404a58, METAL_STEEL);
    },
  },
  sword_lotus_twin: {
    auraPos: [0, 0.9, 0],
    emit: { guard: [0, 0.11, 0.02], mid: [0, 0.53, 0], tip: [0, 1.1, 0], cast: [0, 0.9, 0] },
    build: ({ sw, wc, em }) => {
      const lotusCol = wc || 0xd494ff;
      const lotusEm = em || 0x7e38e8;
      // Silver-amethyst hilt + moonstone pommel + twin crescent guard
      mkMesh(gCyl(0.022, 0.024, 0.18, 6), 0x2e2248, 0, -0.03, 0, sw, 0, CLOTH_OPTS);
      mkMesh(gOcta(0.036, 0), lotusCol, 0, -0.145, 0, sw, lotusEm, SPIRIT_GEM);
      for (const s of [-1, 1]) {
        const arc = mkMesh(gTorus(0.115, 0.016, 4, 10, Math.PI * 0.95), 0xe8eeff, s * 0.058, 0.12, 0, sw, 0x443c66, METAL_STEEL);
        arc.rotation.z = s > 0 ? -Math.PI * 0.48 : Math.PI * 0.52;
      }
      mkMesh(gOcta(0.046, 0), lotusCol, 0, 0.11, 0.036, sw, lotusEm, SPIRIT_GEM);
      // Slender silver blade + luminous spirit spine + twin astral lotus rings
      mkMesh(gTaperedBox(0.05, 0.02, 0.074, 0.026, 0.84), 0xe6eeff, 0, 0.53, 0, sw, 0x584498, METAL_STEEL);
      mkMesh(gTaperedBox(0.018, 0.026, 0.024, 0.03, 0.72), lotusCol, 0, 0.5, 0, sw, lotusEm, SPIRIT_GEM);
      mkMesh(gCone(0.042, 0.17, 4), 0xf6f8ff, 0, 1.03, 0, sw, 0x6a50b8, METAL_STEEL);
      const halo1 = mkMesh(gTorus(0.12, 0.01, 4, 14), lotusCol, 0, 0.24, 0, sw, lotusEm, {
        tex: 'none',
        transparent: true,
        opacity: 0.78,
        unique: true,
      });
      halo1.rotation.x = Math.PI * 0.35;
      const halo2 = mkMesh(gTorus(0.085, 0.008, 4, 12), 0xffcf48, 0, 0.62, 0, sw, 0x805a00, METAL_GOLD);
      halo2.rotation.x = -Math.PI * 0.32;
    },
  },
  sword_novice: {
    auraPos: [0, 0.82, 0],
    emit: { guard: [0, 0.06, 0], mid: [0, 0.44, 0], tip: [0, 0.9, 0], cast: [0, 0.78, 0] },
    build: ({ sw }) => {
      // Crisp engraved steel Sect-Initiate Jian with bronze wing guard, spirit fuller & tassel
      mkMesh(gTaperedBox(0.06, 0.022, 0.078, 0.028, 0.72), 0xcad6e4, 0, 0.42, 0, sw, 0x162230, METAL_STEEL);
      mkMesh(gTaperedBox(0.02, 0.028, 0.026, 0.032, 0.64), 0x5c84a8, 0, 0.39, 0, sw, 0x18344c, SPIRIT_GEM);
      mkMesh(gCone(0.05, 0.14, 4), 0xdce6f2, 0, 0.84, 0, sw, 0x202c38, METAL_STEEL);
      mkMesh(gTaperedBox(0.25, 0.066, 0.2, 0.06, 0.048), 0xc99c4c, 0, 0.055, 0, sw, 0x4a340e, METAL_GOLD);
      for (const s of [-1, 1]) {
        const horn = mkMesh(gCone(0.02, 0.072, 4), 0xe6b858, s * 0.138, 0.08, 0, sw, 0x52380c, METAL_GOLD);
        horn.rotation.z = -s * 0.72;
      }
      mkMesh(gOcta(0.03, 0), 0x70c8ff, 0, 0.06, 0.036, sw, 0x1c78b8, SPIRIT_GEM);
      mkMesh(gCyl(0.023, 0.025, 0.15, 6), 0x4a2f1a, 0, -0.04, 0, sw, 0, CLOTH_OPTS);
      mkMesh(gOcta(0.032, 0), 0xc99c4c, 0, -0.115, 0, sw, 0x4a340e, METAL_GOLD);
      mkMesh(gTaperedBox(0.018, 0.018, 0.034, 0.026, 0.12), 0x3b6ca8, 0, -0.18, 0, sw, 0x102848, CLOTH_OPTS);
    },
  },

  // --- Shields / Hammers / Gauntlets / Axes / Halberds (1) ---
  shield_xianxia: {
    auraPos: [0, 0.08, 0.13],
    emit: { guard: [0, 0.08, 0.09], mid: [0, 0.08, 0.12], tip: [0, 0.08, 0.15], cast: [0, 0.08, 0.14] },
    build: ({ sw, wc, em }) => {
      // Sculpted Xuanwu Immortal Aegis Shield with layered jade-bronze armor plates & glowing core
      mkMesh(gCyl(0.018, 0.018, 0.18, 5), 0x4e2d18, 0, 0.02, -0.02, sw, 0, CLOTH_OPTS);
      mkMesh(gTaperedBox(0.09, 0.04, 0.09, 0.04, 0.04), 0x3b2616, 0, 0.14, 0.01, sw, 0, CLOTH_OPTS);
      mkMesh(gTaperedBox(0.44, 0.044, 0.5, 0.05, 0.35), 0x20352e, 0, 0.14, 0.06, sw, em, METAL_STEEL);
      const lowerPlate = mkMesh(gTaperedBox(0.14, 0.038, 0.44, 0.046, 0.25), 0x20352e, 0, -0.145, 0.06, sw, em, METAL_STEEL);
      lowerPlate.castShadow = false;
      mkMesh(gTaperedBox(0.52, 0.05, 0.48, 0.05, 0.058), 0xe2c060, 0, 0.315, 0.064, sw, 0x553d00, METAL_GOLD);
      mkMesh(gTaperedBox(0.25, 0.048, 0.13, 0.048, 0.054), 0xffd23a, 0, 0.365, 0.066, sw, 0x664400, METAL_GOLD);
      for (const s of [-1, 1]) {
        const sideTrim = mkMesh(gTaperedBox(0.046, 0.048, 0.05, 0.05, 0.37), 0xd9b860, s * 0.23, 0.12, 0.066, sw, 0x553d00, METAL_GOLD);
        sideTrim.rotation.z = s * 0.08;
        mkMesh(gCone(0.038, 0.12, 4), 0xffd23a, s * 0.245, 0.335, 0.07, sw, 0x664400, METAL_GOLD).rotation.z = -s * 0.65;
        mkMesh(gOcta(0.02, 0), wc, s * 0.17, 0.24, 0.092, sw, em, SPIRIT_GEM);
      }
      mkMesh(gCone(0.08, 0.15, 4), 0xd9b860, 0, -0.3, 0.064, sw, 0x553d00, METAL_GOLD).rotation.x = Math.PI;
      const bossRing = mkMesh(gCyl(0.135, 0.152, 0.038, 8), 0xe6c258, 0, 0.08, 0.098, sw, 0x664400, METAL_GOLD);
      bossRing.rotation.x = Math.PI / 2;
      mkMesh(gTorus(0.145, 0.012, 4, 12), wc, 0, 0.08, 0.102, sw, em, SPIRIT_GEM);
      mkMesh(gOcta(0.076, 0), wc, 0, 0.08, 0.122, sw, em, SPIRIT_GEM);
      mkMesh(gTaperedBox(0.036, 0.026, 0.042, 0.026, 0.43), 0xd9b860, 0, 0.06, 0.094, sw, 0x553d00, METAL_GOLD);
      mkMesh(gTaperedBox(0.34, 0.026, 0.34, 0.026, 0.036), 0xd9b860, 0, 0.08, 0.094, sw, 0x553d00, METAL_GOLD);
    },
  },
  shield_captain: {
    auraPos: [0, 0.1, 0.15],
    emit: { guard: [0, 0.1, 0.08], mid: [0, 0.1, 0.12], tip: [0, 0.1, 0.16], cast: [0, 0.1, 0.15] },
    build: ({ sw, wc, em }) => {
      // Domed Celestial Aegis Disc with metallic stepped rings & radiant star crest
      mkMesh(gCyl(0.018, 0.018, 0.18, 5), 0x4e2d18, 0, 0.02, -0.02, sw, 0, CLOTH_OPTS);
      mkMesh(gTaperedBox(0.11, 0.04, 0.11, 0.04, 0.04), 0x3b2616, 0, 0.14, 0.01, sw, 0, CLOTH_OPTS);
      const rimRed = mkMesh(gCyl(0.35, 0.35, 0.036, 12), 0xd8282f, 0, 0.1, 0.055, sw, 0x4a0808, METAL_STEEL);
      rimRed.rotation.x = Math.PI / 2;
      mkMesh(gTorus(0.345, 0.012, 4, 16), 0xf4f8ff, 0, 0.1, 0.068, sw, 0x354050, METAL_STEEL);
      const ringWhite = mkMesh(gCyl(0.28, 0.28, 0.042, 12), 0xedf2f8, 0, 0.1, 0.064, sw, 0x354050, METAL_STEEL);
      ringWhite.rotation.x = Math.PI / 2;
      const ringRed = mkMesh(gCyl(0.215, 0.215, 0.048, 12), 0xd8282f, 0, 0.1, 0.072, sw, 0x4a0808, METAL_STEEL);
      ringRed.rotation.x = Math.PI / 2;
      const centerBlue = mkMesh(gCyl(0.15, 0.15, 0.054, 12), 0x1a4ca8, 0, 0.1, 0.08, sw, 0x0d2860, METAL_STEEL);
      centerBlue.rotation.x = Math.PI / 2;
      for (let k = 0; k < 5; k++) {
        const ang = (k * Math.PI * 2) / 5;
        const tip = mkMesh(gCone(0.032, 0.115, 4), 0xf8fbff, Math.sin(ang) * 0.056, 0.1 + Math.cos(ang) * 0.056, 0.112, sw, 0x6088cc, METAL_STEEL);
        tip.rotation.z = -ang;
      }
      mkMesh(gOcta(0.048, 0), wc || 0xf4f8ff, 0, 0.1, 0.116, sw, em || 0x5588dd, SPIRIT_GEM);
    },
  },
  hammer_thor: {
    auraPos: [0, 0.68, 0],
    emit: { guard: [0, 0.46, 0], mid: [0, 0.65, 0], tip: [0, 0.77, 0], cast: [0, 0.68, 0], alt: [0, 0.65, 0.26] },
    build: ({ sw, wc, em }) => {
      const boltCol = wc || 0x38d8ff;
      const boltEm = em || 0x20b8ff;
      // Chamfered Uru War Hammer with leather-ribbed haft, lightning core & front/back striking faces
      mkMesh(gCyl(0.025, 0.027, 0.56, 6), 0x5a341b, 0, 0.24, 0, sw, 0, CLOTH_OPTS);
      for (const gy of [0.06, 0.16, 0.26]) {
        mkMesh(gTorus(0.028, 0.006, 4, 8), 0x9aa6b4, 0, gy, 0, sw, 0x203040, METAL_STEEL).rotation.x = Math.PI / 2;
      }
      mkMesh(gCyl(0.038, 0.03, 0.058, 8), 0x9aa6b4, 0, -0.05, 0, sw, 0x203040, METAL_STEEL);
      mkMesh(gTorus(0.042, 0.01, 4, 10), 0x6e4222, 0, -0.1, 0, sw, 0, CLOTH_OPTS);
      mkMesh(gCyl(0.042, 0.034, 0.065, 8), 0xc8d2dc, 0, 0.5, 0, sw, 0x304050, METAL_STEEL);
      // Head rotated 90deg around Y so striking caps face front/back (±Z)
      const headGrp = grp(sw, 0, 0, 0);
      headGrp.rotation.y = Math.PI / 2;
      const coreHead = mkMesh(gCyl(0.135, 0.135, 0.4, 8), 0x5b6775, 0, 0.65, 0, headGrp, 0x1c2c3c, METAL_STEEL);
      coreHead.rotation.z = Math.PI / 2;
      coreHead.castShadow = false;
      for (const s of [-1, 1]) {
        const cap = mkMesh(gCyl(0.115, 0.145, 0.075, 8), 0x8fa0b2, s * 0.235, 0.65, 0, headGrp, 0x203848, METAL_STEEL);
        cap.rotation.z = -s * Math.PI * 0.5;
        mkMesh(gTorus(0.128, 0.011, 4, 8), 0xffd24c, s * 0.16, 0.65, 0, headGrp, 0x664400, METAL_GOLD).rotation.y = Math.PI / 2;
      }
      // Glowing thunder rune belt & central arc crystal
      const runeBelt = mkMesh(gCyl(0.142, 0.142, 0.13, 8), boltCol, 0, 0.65, 0, headGrp, boltEm, SPIRIT_GEM);
      runeBelt.rotation.z = Math.PI / 2;
      const strap = mkMesh(gCyl(0.146, 0.146, 0.06, 8), 0x39424d, 0, 0.65, 0, headGrp, 0x101820, DARK_IRON);
      strap.rotation.z = Math.PI / 2;
      mkMesh(gOcta(0.052, 0), boltCol, 0, 0.785, 0, headGrp, boltEm, SPIRIT_GEM);
    },
  },
  gauntlet_iron: {
    auraPos: [0, -0.04, 0],
    emit: { guard: [0, 0.08, 0.02], mid: [0, -0.02, 0], tip: [0, -0.08, 0], cast: [0, -0.08, 0] },
    build: ({ sw, wc, em }) => {
      const coreCol = wc || 0x9cf4ff;
      const coreEm = em || 0x38d8ff;
      // Sculpted Crimson-Gold Armored Power Gauntlet with layered pauldrons & arc core
      mkMesh(gCyl(0.156, 0.142, 0.34, 8), 0xb81d24, 0, 0.18, 0, sw, 0x3a0608, METAL_STEEL);
      mkMesh(gCyl(0.168, 0.154, 0.095, 8), 0xf0c248, 0, 0.29, 0, sw, 0x664400, METAL_GOLD);
      mkMesh(gTaperedBox(0.24, 0.2, 0.22, 0.18, 0.2), 0xd42830, 0, 0.07, 0.02, sw, 0x400a0c, METAL_STEEL);
      // Articulated golden knuckle ridge & armored finger plates
      mkMesh(gTaperedBox(0.23, 0.21, 0.19, 0.18, 0.07), 0xf5cb52, 0, -0.02, 0.025, sw, 0x664400, METAL_GOLD);
      for (const fx of [-0.07, 0, 0.07]) {
        mkMesh(gBox(0.048, 0.06, 0.055), 0xffe27a, fx, -0.04, 0.1, sw, 0x664400, METAL_GOLD);
      }
      mkMesh(gCyl(0.088, 0.088, 0.04, 10), coreCol, 0, -0.062, 0, sw, coreEm, SPIRIT_GEM);
      mkMesh(gTorus(0.096, 0.014, 4, 10), 0xf5cb52, 0, -0.058, 0, sw, 0x664400, METAL_GOLD).rotation.x = Math.PI / 2;
      mkMesh(gOcta(0.05, 0), coreCol, 0, 0.08, 0.138, sw, coreEm, SPIRIT_GEM);
      mkMesh(gTorus(0.064, 0.01, 4, 8), 0xf5cb52, 0, 0.08, 0.13, sw, 0x664400, METAL_GOLD);
    },
  },
  fist_titan: {
    auraPos: [0, -0.05, 0.02],
    emit: { guard: [0, 0.12, 0.04], mid: [0, -0.02, 0], tip: [0, -0.11, 0], cast: [0, -0.11, 0] },
    build: ({ sw, wc, em, isLeft }) => {
      const jadeCol = wc || 0x34e86a;
      const jadeEm = em || 0x129a3e;
      const dir = isLeft ? -1 : 1;
      // Sculpted Obsidian-Jade & Royal-Purple Armored Titan Gauntlet
      mkMesh(gCyl(0.18, 0.154, 0.34, 8), 0x43216c, 0, 0.21, 0, sw, 0x18092c, CLOTH_OPTS);
      mkMesh(gCyl(0.194, 0.172, 0.078, 8), 0x261240, 0, 0.315, 0, sw, 0x10061e, DARK_IRON);
      mkMesh(gTorus(0.188, 0.016, 5, 8), 0xe8bc48, 0, 0.352, 0, sw, 0x5c4008, METAL_GOLD).rotation.x = Math.PI / 2;
      mkMesh(gTorus(0.17, 0.014, 5, 8), 0xe8bc48, 0, 0.165, 0, sw, 0x5c4008, METAL_GOLD).rotation.x = Math.PI / 2;
      // Layered armored forearm plates & glowing rune seam
      for (const s of [-1, 1]) {
        const guard = mkMesh(
          gTaperedBox(0.058, 0.16, 0.044, 0.13, 0.22),
          0x1e262e,
          s * 0.172,
          0.22,
          0.01,
          sw,
          0x0a1216,
          DARK_IRON
        );
        guard.rotation.z = -s * 0.08;
        const seam = mkMesh(gBox(0.016, 0.16, 0.028), jadeCol, s * 0.198, 0.22, 0.012, sw, jadeEm, SPIRIT_GEM);
        seam.rotation.z = -s * 0.08;
      }
      // Forearm clasp shield plate on +Z
      mkMesh(gTaperedBox(0.16, 0.042, 0.125, 0.036, 0.13), 0x249c48, 0, 0.24, 0.165, sw, 0x0b421c, DARK_IRON);
      mkMesh(gOcta(0.034, 0), jadeCol, 0, 0.24, 0.192, sw, jadeEm, SPIRIT_GEM);
      // Heavy beveled emerald-steel fist casing & obsidian cross-strap
      mkMesh(gTaperedBox(0.285, 0.245, 0.255, 0.215, 0.21), 0x20a448, 0, 0.055, 0.025, sw, 0x0a441c, DARK_IRON);
      mkMesh(gTaperedBox(0.296, 0.258, 0.286, 0.248, 0.052), 0x222a32, 0, 0.115, 0.025, sw, 0x0b1014, DARK_IRON);
      // Articulated inner thumb bumper
      const thumb = mkMesh(gTaperedBox(0.095, 0.105, 0.075, 0.085, 0.14), 0x1a863a, -dir * 0.162, 0.02, 0.055, sw, 0x083818, DARK_IRON);
      thumb.rotation.z = -dir * 0.36;
      mkMesh(gBox(0.052, 0.05, 0.056), 0xe8bc48, -dir * 0.185, -0.025, 0.068, sw, 0x5c4008, METAL_GOLD);
      // Beveled golden-emerald 4-knuckle ram ridge & gem studs
      mkMesh(gTaperedBox(0.278, 0.238, 0.242, 0.205, 0.078), 0xdcb03e, 0, -0.038, 0.028, sw, 0x583c08, METAL_GOLD);
      for (const fx of [-0.096, -0.032, 0.032, 0.096]) {
        const stud = mkMesh(gCone(0.034, 0.068, 4), jadeCol, fx, -0.065, 0.128, sw, jadeEm, SPIRIT_GEM);
        stud.rotation.x = Math.PI * 0.56;
        mkMesh(gBox(0.048, 0.044, 0.03), 0x222a32, fx, -0.048, 0.112, sw, 0x0a1014, DARK_IRON);
      }
      // Recessed glowing octagonal gamma-jade core on back of fist
      mkMesh(gCyl(0.088, 0.096, 0.032, 8), 0x202830, 0, 0.072, 0.15, sw, 0x0a1014, DARK_IRON).rotation.x = Math.PI / 2;
      mkMesh(gTorus(0.086, 0.015, 5, 8), 0xf0c850, 0, 0.072, 0.162, sw, 0x664400, METAL_GOLD);
      mkMesh(gOcta(0.062, 0), 0xb8ffd4, 0, 0.072, 0.172, sw, jadeEm, SPIRIT_GEM);
      // Palm impact emitter ring underneath
      mkMesh(gCyl(0.092, 0.08, 0.032, 8), jadeCol, 0, -0.082, 0.015, sw, jadeEm, SPIRIT_GEM);
      mkMesh(gTorus(0.102, 0.013, 4, 8), 0xf0c850, 0, -0.078, 0.015, sw, 0x664400, METAL_GOLD).rotation.x = Math.PI / 2;
      // Subtle translucent emerald aura shell around core
      const aura = mkMesh(gOcta(0.108, 0), jadeCol, 0, 0.072, 0.175, sw, jadeEm, {
        tex: 'none',
        transparent: true,
        opacity: 0.28,
        depthWrite: false,
        unique: true,
      });
      aura.castShadow = false;
    },
  },
  fist_jade_crag: {
    auraPos: [0, -0.04, 0.05],
    emit: { guard: [0, 0.14, 0.06], mid: [0, -0.02, 0.02], tip: [0, -0.14, 0.02], cast: [0, -0.14, 0.02] },
    build: ({ sw, wc, em, isLeft }) => {
      const crysCol = wc || 0x52ff96;
      const crysEm = em || 0x16a84c;
      const dir = isLeft ? -1 : 1;
      // Primal Volcanic-Basalt & Raw Emerald Crystal-Cluster Gauntlet
      mkMesh(gCyl(0.172, 0.15, 0.34, 6), 0x2c3238, 0, 0.21, 0, sw, 0x0e1416, CLOTH_OPTS);
      mkMesh(gCyl(0.184, 0.168, 0.095, 6), 0x3b424a, 0, 0.31, 0, sw, 0x141a1e, CLOTH_OPTS);
      // Ancient bronze-gold binding rings & seal straps
      for (const ry of [0.155, 0.265, 0.348]) {
        mkMesh(gTorus(0.178 + (ry - 0.155) * 0.08, 0.015, 4, 6), 0xc89638, 0, ry, 0, sw, 0x4c3408, METAL_GOLD).rotation.x =
          Math.PI / 2;
      }
      // Carved stone forearm talisman seal + glowing fissure vein
      mkMesh(gBox(0.088, 0.14, 0.036), 0xd8a642, 0, 0.22, 0.168, sw, 0x543808, METAL_GOLD);
      mkMesh(gBox(0.032, 0.18, 0.028), crysCol, 0, 0.21, 0.16, sw, crysEm, SPIRIT_GEM);
      // Massive craggy basalt fist core with layered stone slabs
      const crag = mkMesh(gDodeca(0.188, 0), 0x2e363c, 0, 0.04, 0.025, sw, 0x0c1414, CLOTH_OPTS);
      crag.scale.set(1.02, 0.92, 0.96);
      mkMesh(gTaperedBox(0.28, 0.23, 0.24, 0.19, 0.16), 0x3b444c, 0, 0.06, 0.035, sw, 0x101818, CLOTH_OPTS);
      // Glowing magma-jade crack seams through the fist
      const veinH = mkMesh(gBox(0.295, 0.026, 0.225), crysCol, 0, 0.055, 0.035, sw, crysEm, SPIRIT_GEM);
      veinH.rotation.z = dir * 0.18;
      // Inner stone thumb slab
      const thumb = mkMesh(gDodeca(0.072, 0), 0x363e46, -dir * 0.165, 0.01, 0.06, sw, 0x0c1214, CLOTH_OPTS);
      thumb.scale.set(0.86, 1.15, 0.9);
      // Erupting asymmetric raw emerald crystal spikes along outer forearm
      const forearmSpikes: [number, number, number, number, number, number, number][] = [
        [dir * 0.175, 0.3, 0.03, 0.052, 0.2, -dir * 0.72, 0.18],
        [dir * 0.195, 0.2, -0.02, 0.06, 0.24, -dir * 0.96, -0.14],
        [dir * 0.17, 0.11, 0.05, 0.046, 0.17, -dir * 1.12, 0.22],
        [-dir * 0.165, 0.27, 0.02, 0.036, 0.13, dir * 0.85, 0.1],
      ];
      for (const [x, y, z, r, h, rz, rx] of forearmSpikes) {
        const sp = mkMesh(gCone(r, h, 5), crysCol, x, y, z, sw, crysEm, SPIRIT_GEM);
        sp.rotation.set(rx, 0.3, rz);
      }
      // Central giant emerald crystal cluster bursting from back of fist
      const mainSpire = mkMesh(gCone(0.072, 0.23, 5), 0xb8ffd6, 0, 0.075, 0.21, sw, crysEm, SPIRIT_GEM);
      mainSpire.rotation.x = Math.PI * 0.44;
      for (const s of [-1, 1]) {
        const sideSpire = mkMesh(gCone(0.046, 0.155, 5), crysCol, s * 0.072, 0.095, 0.185, sw, crysEm, SPIRIT_GEM);
        sideSpire.rotation.set(Math.PI * 0.38, 0, -s * 0.42);
      }
      // Jagged staggered crystal knuckle horns
      const knSpikes: [number, number, number, number][] = [
        [-0.098, 0.04, 0.11, 0.22],
        [-0.034, 0.048, 0.145, 0.06],
        [0.034, 0.05, 0.155, -0.06],
        [0.098, 0.038, 0.115, -0.22],
      ];
      for (const [kx, r, h, rz] of knSpikes) {
        const horn = mkMesh(gCone(r, h, 5), crysCol, kx, -0.088, 0.092, sw, crysEm, SPIRIT_GEM);
        horn.rotation.set(Math.PI * 0.78, 0, rz);
      }
      // Glowing crystal impact point underneath
      const tip = mkMesh(gOcta(0.082, 0), 0xa8ffca, 0, -0.098, 0.01, sw, crysEm, SPIRIT_GEM);
      tip.scale.set(1.15, 0.65, 1.0);
    },
  },
  gauntlet_gamma: {
    auraPos: [0, -0.04, 0.03],
    emit: { guard: [0, 0.14, 0.05], mid: [0, -0.02, 0], tip: [0, -0.12, 0], cast: [0, -0.12, 0], alt: [0.22, 0.18, 0] },
    build: ({ sw, wc, em, isLeft }) => {
      const gamCol = wc || 0x30ff82;
      const gamEm = em || 0x0cb856;
      const dir = isLeft ? -1 : 1;
      // Sleek Heavy Xianxia-Mecha Gamma Reactor Power Gauntlet
      mkMesh(gCyl(0.168, 0.146, 0.36, 8), 0x202832, 0, 0.21, 0, sw, 0x0a1018, METAL_STEEL);
      mkMesh(gCyl(0.182, 0.164, 0.11, 8), 0x4d257c, 0, 0.315, 0, sw, 0x1c0b34, METAL_STEEL);
      mkMesh(gTorus(0.186, 0.013, 5, 10), 0xf2ca52, 0, 0.365, 0, sw, 0x664400, METAL_GOLD).rotation.x = Math.PI / 2;
      mkMesh(gTorus(0.172, 0.012, 5, 10), 0xf2ca52, 0, 0.258, 0, sw, 0x664400, METAL_GOLD).rotation.x = Math.PI / 2;
      // Triple ascending glowing gamma reactor coils along forearm +Z
      for (let i = 0; i < 3; i++) {
        const cy = 0.185 + i * 0.062;
        mkMesh(gBox(0.118 - i * 0.01, 0.036, 0.042), 0x2d3846, 0, cy, 0.158, sw, 0x0c1218, DARK_IRON);
        mkMesh(gBox(0.088 - i * 0.008, 0.016, 0.022), gamCol, 0, cy, 0.178, sw, gamEm, SPIRIT_GEM);
      }
      // Twin angled wing-stabilizer vent fins flaring off the sides
      for (const s of [-1, 1]) {
        const fin = mkMesh(
          gTaperedBox(0.034, 0.17, 0.024, 0.09, 0.3),
          0x4d257c,
          s * 0.19,
          0.19,
          -0.01,
          sw,
          0x1c0b34,
          METAL_STEEL
        );
        fin.rotation.z = -s * 0.22;
        const finTrim = mkMesh(
          gTaperedBox(0.018, 0.036, 0.014, 0.022, 0.27),
          0xf2ca52,
          s * 0.208,
          0.195,
          0.052,
          sw,
          0x664400,
          METAL_GOLD
        );
        finTrim.rotation.z = -s * 0.22;
        const vent = mkMesh(gBox(0.016, 0.21, 0.038), gamCol, s * 0.21, 0.19, 0.0, sw, gamEm, SPIRIT_GEM);
        vent.rotation.z = -s * 0.22;
      }
      // Armored angular cyber-fist casing
      mkMesh(gTaperedBox(0.272, 0.23, 0.24, 0.195, 0.2), 0x26313e, 0, 0.05, 0.024, sw, 0x0c141c, METAL_STEEL);
      mkMesh(gTaperedBox(0.22, 0.055, 0.18, 0.045, 0.14), 0x542988, 0, 0.07, 0.132, sw, 0x1e0c36, METAL_STEEL);
      // Inner armored thumb bumper
      const thumb = mkMesh(gTaperedBox(0.084, 0.095, 0.068, 0.078, 0.13), 0x2c3846, -dir * 0.158, 0.015, 0.05, sw, 0x0c1218, METAL_STEEL);
      thumb.rotation.z = -dir * 0.34;
      mkMesh(gOcta(0.028, 0), gamCol, -dir * 0.182, -0.02, 0.072, sw, gamEm, SPIRIT_GEM);
      // Razor-beveled golden knuckle-blade ram & 3 plasma emitter slits
      mkMesh(gTaperedBox(0.274, 0.228, 0.252, 0.198, 0.076), 0xf2ca52, 0, -0.038, 0.028, sw, 0x664400, METAL_GOLD);
      for (const fx of [-0.078, 0, 0.078]) {
        mkMesh(gBox(0.046, 0.048, 0.05), 0x1c242c, fx, -0.052, 0.118, sw, 0x080c10, DARK_IRON);
        mkMesh(gBox(0.032, 0.022, 0.028), 0xc4ffea, fx, -0.055, 0.138, sw, gamEm, SPIRIT_GEM);
      }
      // Blazing triple-ring Gamma Arc Core on back of hand
      mkMesh(gTorus(0.094, 0.014, 5, 12), 0xf2ca52, 0, 0.072, 0.165, sw, 0x664400, METAL_GOLD);
      mkMesh(gTorus(0.068, 0.011, 5, 12), gamCol, 0, 0.072, 0.178, sw, gamEm, SPIRIT_GEM);
      mkMesh(gOcta(0.048, 0), 0xe2fff5, 0, 0.072, 0.182, sw, gamEm, SPIRIT_GEM);
      // Radiant Gamma Palm Cannon underneath
      mkMesh(gCyl(0.105, 0.088, 0.038, 12), 0xe2fff5, 0, -0.084, 0.018, sw, gamEm, SPIRIT_GEM);
      mkMesh(gTorus(0.114, 0.014, 5, 12), 0xf2ca52, 0, -0.08, 0.018, sw, 0x664400, METAL_GOLD).rotation.x = Math.PI / 2;
      mkMesh(gTorus(0.132, 0.009, 4, 14), gamCol, 0, -0.105, 0.018, sw, gamEm, {
        tex: 'none',
        transparent: true,
        opacity: 0.72,
        depthWrite: false,
        unique: true,
      }).rotation.x = Math.PI / 2;
      // Floating translucent forearm plasma halo ring
      const halo = mkMesh(gTorus(0.228, 0.01, 4, 16), gamCol, 0, 0.21, 0, sw, gamEm, {
        tex: 'none',
        transparent: true,
        opacity: 0.62,
        depthWrite: false,
        unique: true,
      });
      halo.rotation.set(Math.PI * 0.44, 0.18, 0.14);
    },
  },
  knuckle_dragon_titan: {
    auraPos: [0, -0.03, 0.05],
    emit: { guard: [0, 0.14, 0.06], mid: [0, -0.01, 0.03], tip: [0, -0.14, 0.02], cast: [0, -0.14, 0.02], alt: [0.24, 0.22, 0] },
    build: ({ sw, wc, em, isLeft }) => {
      const celCol = wc || 0x70ffaa;
      const celEm = em || 0x1ac866;
      const dir = isLeft ? -1 : 1;
      // Immortal Celestial Jade-Dragon Beast Gauntlet (Ivory-Gold & Imperial Jade)
      mkMesh(gCyl(0.172, 0.148, 0.35, 8), 0x14723a, 0, 0.21, 0, sw, 0x06361a, METAL_STEEL);
      mkMesh(gCyl(0.188, 0.168, 0.1, 8), 0xf0f6f0, 0, 0.315, 0, sw, 0x244830, METAL_STEEL);
      mkMesh(gTorus(0.194, 0.018, 5, 10), 0xffd452, 0, 0.365, 0, sw, 0x6e4a00, METAL_GOLD).rotation.x = Math.PI / 2;
      mkMesh(gTorus(0.176, 0.014, 5, 10), 0xffd452, 0, 0.258, 0, sw, 0x6e4a00, METAL_GOLD).rotation.x = Math.PI / 2;
      // Twin layered floating celestial golden wing-fins on sides
      for (const s of [-1, 1]) {
        const wingHi = mkMesh(
          gTaperedBox(0.028, 0.16, 0.02, 0.075, 0.29),
          0xffd85c,
          s * 0.215,
          0.25,
          -0.02,
          sw,
          0x785000,
          METAL_GOLD
        );
        wingHi.rotation.z = -s * 0.44;
        wingHi.rotation.y = s * 0.2;
        const wingLo = mkMesh(
          gTaperedBox(0.024, 0.13, 0.018, 0.06, 0.22),
          celCol,
          s * 0.205,
          0.145,
          -0.035,
          sw,
          celEm,
          SPIRIT_GEM
        );
        wingLo.rotation.z = -s * 0.36;
        wingLo.rotation.y = s * 0.18;
      }
      // Sculpted imperial-jade & ivory fist chassis
      mkMesh(gTaperedBox(0.278, 0.236, 0.246, 0.202, 0.2), 0x168042, 0, 0.052, 0.024, sw, 0x063a1c, METAL_STEEL);
      mkMesh(gTaperedBox(0.25, 0.19, 0.22, 0.16, 0.085), 0xf4f9f4, 0, 0.13, 0.028, sw, 0x264830, METAL_STEEL);
      // Inner ivory-gold thumb guard
      const thumb = mkMesh(gTaperedBox(0.088, 0.098, 0.07, 0.08, 0.135), 0xffd452, -dir * 0.162, 0.015, 0.052, sw, 0x6e4a00, METAL_GOLD);
      thumb.rotation.z = -dir * 0.36;
      // 3D Sculpted Golden Dragon-Maw Crest wrapping the back of the fist & knuckles
      mkMesh(gTaperedBox(0.26, 0.095, 0.19, 0.072, 0.19), 0xffd452, 0, 0.075, 0.142, sw, 0x704c00, METAL_GOLD);
      const snout = mkMesh(gTaperedBox(0.18, 0.08, 0.125, 0.055, 0.12), 0xffe27a, 0, -0.025, 0.168, sw, 0x785200, METAL_GOLD);
      snout.rotation.x = 0.2;
      // Twin fierce glowing emerald dragon eyes & forehead star jewel
      for (const s of [-1, 1]) {
        const eye = mkMesh(gOcta(0.032, 0), 0xe6fff2, s * 0.068, 0.082, 0.194, sw, celEm, SPIRIT_GEM);
        eye.scale.set(1.25, 0.72, 0.8);
        // Swept-back curved twin dragon horns (2-segment)
        const hornBase = mkMesh(gCone(0.036, 0.165, 5), 0xffd452, s * 0.105, 0.2, 0.165, sw, 0x6e4a00, METAL_GOLD);
        hornBase.rotation.set(-0.36, 0, -s * 0.44);
        const hornTip = mkMesh(gCone(0.024, 0.145, 5), celCol, s * 0.165, 0.315, 0.115, sw, celEm, SPIRIT_GEM);
        hornTip.rotation.set(-0.52, 0, -s * 0.62);
      }
      mkMesh(gOcta(0.048, 0), 0xd8ffe8, 0, 0.142, 0.196, sw, celEm, SPIRIT_GEM);
      // 4 snarling golden fangs along the knuckle jaw lip
      const fangs: [number, number, number][] = [
        [-0.086, 0.032, 0.118],
        [-0.032, 0.026, 0.095],
        [0.032, 0.026, 0.095],
        [0.086, 0.032, 0.118],
      ];
      for (const [fx, r, h] of fangs) {
        const fang = mkMesh(gCone(r, h, 4), 0xfff0a8, fx, -0.092, 0.132, sw, 0x7a5600, METAL_GOLD);
        fang.rotation.x = Math.PI - 0.18;
      }
      // Blazing dragon-breath jade core inside the palm/jaw
      mkMesh(gCyl(0.11, 0.09, 0.04, 12), 0xe8fff2, 0, -0.084, 0.022, sw, celEm, SPIRIT_GEM);
      mkMesh(gTorus(0.12, 0.015, 5, 12), 0xffd452, 0, -0.08, 0.022, sw, 0x704c00, METAL_GOLD).rotation.x = Math.PI / 2;
      // Double floating luminous celestial halo rings
      const haloWrist = mkMesh(gTorus(0.245, 0.012, 5, 18), celCol, 0, 0.28, 0, sw, celEm, {
        tex: 'none',
        transparent: true,
        opacity: 0.72,
        depthWrite: false,
        unique: true,
      });
      haloWrist.rotation.set(Math.PI * 0.42, 0.22, -0.18);
      const haloFist = mkMesh(gTorus(0.168, 0.01, 4, 16), 0xffe484, 0, 0.04, 0.19, sw, 0xffb830, {
        tex: 'none',
        transparent: true,
        opacity: 0.74,
        depthWrite: false,
        unique: true,
      });
      haloFist.rotation.set(0.25, 0.18, 0.3);
    },
  },
  hammer_monolith: {
    auraPos: [0, 0.7, 0],
    emit: { guard: [0, 0.48, 0], mid: [0, 0.68, 0], tip: [0, 0.98, 0], cast: [0, 0.7, 0], alt: [0, 0.68, 0.32], altL: [0, 0.68, -0.32] },
    build: ({ sw, wc, em }) => {
      const jadeCol = wc || 0x38ff88;
      const jadeEm = em || 0x10a84c;
      // Colossal Ancient Runic Jade-Monolith Two-Handed Warhammer
      mkMesh(gCyl(0.028, 0.032, 0.72, 6), 0x262c34, 0, 0.24, 0, sw, 0x0a1014, DARK_IRON);
      // Royal-purple leather grip wrap & gold binding rings
      mkMesh(gCyl(0.033, 0.034, 0.32, 6), 0x4b2478, 0, 0.1, 0, sw, 0x18082c, CLOTH_OPTS);
      for (const gy of [-0.04, 0.08, 0.2, 0.38]) {
        mkMesh(gTorus(0.037, 0.009, 4, 8), 0xe8bc48, 0, gy, 0, sw, 0x5c4008, METAL_GOLD).rotation.x = Math.PI / 2;
      }
      // Heavy spiked emerald-crystal counterweight pommel
      mkMesh(gCyl(0.048, 0.038, 0.075, 6), 0xe8bc48, 0, -0.145, 0, sw, 0x5c4008, METAL_GOLD);
      mkMesh(gOcta(0.056, 0), jadeCol, 0, -0.21, 0, sw, jadeEm, SPIRIT_GEM);
      // Flared golden lotus socket collar gripping the monolith head
      mkMesh(gCyl(0.088, 0.048, 0.125, 8), 0xeec44e, 0, 0.51, 0, sw, 0x624408, METAL_GOLD);
      // Head rotated 90deg around Y so striking ram faces point front/back (±Z)
      const headGrp = grp(sw, 0, 0, 0);
      headGrp.rotation.y = Math.PI / 2;
      for (const s of [-1, 1]) {
        const bracket = mkMesh(gTaperedBox(0.04, 0.09, 0.026, 0.06, 0.16), 0xffd452, s * 0.095, 0.54, 0, headGrp, 0x664400, METAL_GOLD);
        bracket.rotation.z = -s * 0.55;
      }
      // Massive hexagonal basalt-obsidian monolith head split by glowing emerald fissure core
      const headCore = mkMesh(gCyl(0.155, 0.155, 0.46, 6), 0x252c34, 0, 0.68, 0, headGrp, 0x0c1414, DARK_IRON);
      headCore.rotation.z = Math.PI / 2;
      const fissure = mkMesh(gCyl(0.164, 0.164, 0.145, 6), jadeCol, 0, 0.68, 0, headGrp, jadeEm, SPIRIT_GEM);
      fissure.rotation.z = Math.PI / 2;
      const centerBand = mkMesh(gCyl(0.17, 0.17, 0.056, 6), 0x1e242c, 0, 0.68, 0, headGrp, 0x0a0e12, DARK_IRON);
      centerBand.rotation.z = Math.PI / 2;
      // Glowing cheek rune core gems
      for (const sz of [-1, 1]) {
        mkMesh(gOcta(0.062, 0), 0xc4ffdc, 0, 0.68, sz * 0.168, headGrp, jadeEm, SPIRIT_GEM);
        mkMesh(gTorus(0.076, 0.011, 4, 8), 0xf2ca52, 0, 0.68, sz * 0.162, headGrp, 0x664400, METAL_GOLD);
      }
      // Both striking ram faces with gold rims, glowing rune rings & starburst crystal studs
      for (const s of [-1, 1]) {
        mkMesh(gTorus(0.16, 0.016, 4, 6), 0xf2ca52, s * 0.12, 0.68, 0, headGrp, 0x664400, METAL_GOLD).rotation.y = Math.PI / 2;
        mkMesh(gTorus(0.164, 0.018, 4, 6), 0xf2ca52, s * 0.215, 0.68, 0, headGrp, 0x664400, METAL_GOLD).rotation.y = Math.PI / 2;
        const cap = mkMesh(gCyl(0.126, 0.164, 0.088, 6), 0x3b4652, s * 0.268, 0.68, 0, headGrp, 0x121c22, METAL_STEEL);
        cap.rotation.z = -s * Math.PI * 0.5;
        mkMesh(gTorus(0.092, 0.014, 4, 6), jadeCol, s * 0.31, 0.68, 0, headGrp, jadeEm, SPIRIT_GEM).rotation.y = Math.PI / 2;
        const ramTip = mkMesh(gCone(0.048, 0.095, 4), 0xb8ffd6, s * 0.338, 0.68, 0, headGrp, jadeEm, SPIRIT_GEM);
        ramTip.rotation.z = -s * Math.PI * 0.5;
        for (const a of [0, Math.PI * 0.5, Math.PI, Math.PI * 1.5]) {
          const stud = mkMesh(
            gCone(0.024, 0.058, 4),
            jadeCol,
            s * 0.322,
            0.68 + Math.cos(a) * 0.088,
            Math.sin(a) * 0.088,
            headGrp,
            jadeEm,
            SPIRIT_GEM
          );
          stud.rotation.z = -s * Math.PI * 0.5;
        }
      }
      // Jagged emerald crystal crown erupting from top of monolith
      mkMesh(gCone(0.072, 0.23, 5), 0xc0ffda, 0, 0.91, 0, headGrp, jadeEm, SPIRIT_GEM);
      for (const s of [-1, 1]) {
        const shard = mkMesh(gCone(0.042, 0.15, 5), jadeCol, s * 0.085, 0.875, 0, headGrp, jadeEm, SPIRIT_GEM);
        shard.rotation.z = -s * 0.42;
      }
      // Floating translucent emerald seismic halo ring around head
      const halo = mkMesh(gTorus(0.24, 0.011, 4, 16), jadeCol, 0, 0.68, 0, headGrp, jadeEm, {
        tex: 'none',
        transparent: true,
        opacity: 0.58,
        depthWrite: false,
        unique: true,
      });
      halo.rotation.set(Math.PI * 0.36, Math.PI * 0.25, 0);
    },
  },
  axe_colossus_jade: {
    auraPos: [0, 0.72, 0],
    emit: { guard: [0, 0.48, 0], mid: [0, 0.72, 0.04], tip: [0, 1.14, 0], cast: [0, 0.74, 0.06], alt: [0.38, 0.72, 0], altL: [-0.38, 0.72, 0] },
    build: ({ sw, wc, em }) => {
      const edgeCol = wc || 0x52ff98;
      const edgeEm = em || 0x12b858;
      // Immortal Twin-Crescent Emerald-Gold Colossus Greataxe
      mkMesh(gCyl(0.025, 0.03, 1.04, 6), 0x261d34, 0, 0.36, 0, sw, 0x0e0818, DARK_IRON);
      mkMesh(gCyl(0.031, 0.032, 0.34, 6), 0x522882, 0, 0.12, 0, sw, 0x1a0a2e, CLOTH_OPTS);
      for (const gy of [-0.04, 0.08, 0.22, 0.38]) {
        mkMesh(gTorus(0.035, 0.008, 4, 8), 0xffd452, 0, gy, 0, sw, 0x664400, METAL_GOLD).rotation.x = Math.PI / 2;
      }
      // Double-winged spear-butt counterweight pommel
      mkMesh(gCyl(0.046, 0.034, 0.075, 6), 0xffd452, 0, -0.15, 0, sw, 0x664400, METAL_GOLD);
      mkMesh(gCone(0.046, 0.12, 4), edgeCol, 0, -0.23, 0, sw, edgeEm, SPIRIT_GEM).rotation.x = Math.PI;
      for (const s of [-1, 1]) {
        const pWing = mkMesh(gCone(0.022, 0.095, 4), 0xffd452, s * 0.055, -0.165, 0, sw, 0x664400, METAL_GOLD);
        pWing.rotation.z = s * 1.1;
      }
      // Flared golden dragon-collar & open-frame celestial core hub
      mkMesh(gCyl(0.078, 0.044, 0.12, 8), 0xffd452, 0, 0.5, 0, sw, 0x664400, METAL_GOLD);
      mkMesh(gTaperedBox(0.155, 0.115, 0.135, 0.095, 0.26), 0x241c32, 0, 0.72, 0, sw, 0x100a1a, DARK_IRON);
      // Crown apex spire flanked by swept golden dragon-horn spikes
      mkMesh(gCone(0.062, 0.26, 4), 0xd2ffe4, 0, 1.0, 0, sw, edgeEm, SPIRIT_GEM);
      mkMesh(gCyl(0.056, 0.044, 0.07, 6), 0xffd452, 0, 0.87, 0, sw, 0x664400, METAL_GOLD);
      for (const s of [-1, 1]) {
        const apexHorn = mkMesh(gCone(0.028, 0.16, 4), 0xffd452, s * 0.088, 0.91, 0, sw, 0x664400, METAL_GOLD);
        apexHorn.rotation.z = -s * 0.48;
      }
      // Radiant star-heart emerald core & intersecting floating halos at hub
      for (const sz of [-1, 1]) {
        mkMesh(gOcta(0.078, 0), 0xc8ffde, 0, 0.72, sz * 0.062, sw, edgeEm, SPIRIT_GEM);
      }
      const hubHaloG = mkMesh(gTorus(0.125, 0.013, 5, 14), 0xffd452, 0, 0.72, 0, sw, 0x6e4a00, METAL_GOLD);
      hubHaloG.rotation.y = Math.PI * 0.14;
      const hubHaloE = mkMesh(gTorus(0.165, 0.011, 4, 16), edgeCol, 0, 0.72, 0, sw, edgeEm, {
        tex: 'none',
        transparent: true,
        opacity: 0.72,
        depthWrite: false,
        unique: true,
      });
      hubHaloE.rotation.set(Math.PI * 0.28, -0.22, 0.2);
      // Massive sweeping twin double-crescent blades (upper horn + lower bearded hook)
      for (const s of [-1, 1]) {
        const collar = mkMesh(gTaperedBox(0.14, 0.058, 0.22, 0.042, 0.15), 0xffd452, s * 0.115, 0.72, 0, sw, 0x664400, METAL_GOLD);
        collar.rotation.z = -s * Math.PI * 0.5;
        // Upper swept crescent lobe
        const upCheek = mkMesh(gTaperedBox(0.24, 0.042, 0.11, 0.028, 0.28), 0x262038, s * 0.225, 0.805, 0, sw, 0x100c1e, METAL_STEEL);
        upCheek.rotation.z = -s * 1.18;
        const upSpine = mkMesh(gTaperedBox(0.036, 0.05, 0.02, 0.032, 0.28), 0xffd452, s * 0.215, 0.875, 0, sw, 0x664400, METAL_GOLD);
        upSpine.rotation.z = -s * 0.92;
        const upEdge = mkMesh(gTaperedBox(0.29, 0.014, 0.14, 0.022, 0.088), edgeCol, s * 0.34, 0.82, 0, sw, edgeEm, SPIRIT_GEM);
        upEdge.rotation.z = -s * 1.24;
        // Lower swept bearded lobe
        const loCheek = mkMesh(gTaperedBox(0.22, 0.042, 0.1, 0.028, 0.26), 0x262038, s * 0.22, 0.63, 0, sw, 0x100c1e, METAL_STEEL);
        loCheek.rotation.z = -s * 1.96;
        const loSpine = mkMesh(gTaperedBox(0.034, 0.048, 0.018, 0.03, 0.26), 0xffd452, s * 0.21, 0.56, 0, sw, 0x664400, METAL_GOLD);
        loSpine.rotation.z = -s * 2.22;
        const loEdge = mkMesh(gTaperedBox(0.27, 0.014, 0.13, 0.022, 0.085), edgeCol, s * 0.33, 0.615, 0, sw, edgeEm, SPIRIT_GEM);
        loEdge.rotation.z = -s * 1.9;
        // Center unifying plasma crescent seam & translucent outer energy aura
        const midEdge = mkMesh(gTaperedBox(0.18, 0.016, 0.14, 0.024, 0.082), 0xd2ffe4, s * 0.355, 0.72, 0, sw, edgeEm, SPIRIT_GEM);
        midEdge.rotation.z = -s * Math.PI * 0.5;
        const auraArc = mkMesh(gTaperedBox(0.49, 0.008, 0.32, 0.01, 0.1), edgeCol, s * 0.388, 0.72, 0, sw, edgeEm, {
          tex: 'none',
          transparent: true,
          opacity: 0.32,
          depthWrite: false,
          unique: true,
        });
        auraArc.rotation.z = -s * Math.PI * 0.5;
        auraArc.castShadow = false;
      }
    },
  },
  gauntlet_nano: {
    auraPos: [0, -0.04, 0],
    emit: { guard: [0, 0.1, 0], mid: [0, -0.02, 0], tip: [0, -0.085, 0], cast: [0, -0.085, 0], alt: [0.15, 0.04, 0] },
    build: ({ sw, wc, em }) => {
      const nanoCol = wc || 0xffa058;
      const nanoEm = em || 0xff5a20;
      // Sleek Nano-Array Energy Gauntlet with side stabilizer fins & plasma emitter
      mkMesh(gCyl(0.15, 0.136, 0.36, 8), 0x8f1a24, 0, 0.19, 0, sw, 0x30080c, METAL_STEEL);
      mkMesh(gCyl(0.16, 0.148, 0.1, 8), 0xe0b040, 0, 0.295, 0, sw, 0x553800, METAL_GOLD);
      mkMesh(gTaperedBox(0.22, 0.19, 0.18, 0.16, 0.18), 0xa81f2c, 0, 0.06, 0.018, sw, 0x3c0a10, METAL_STEEL);
      mkMesh(gTaperedBox(0.21, 0.19, 0.17, 0.15, 0.065), 0xe6b84c, 0, -0.02, 0.022, sw, 0x664400, METAL_GOLD);
      for (const s of [-1, 1]) {
        const fin = mkMesh(gTaperedBox(0.03, 0.16, 0.022, 0.1, 0.26), 0xff5a30, s * 0.158, 0.14, 0, sw, 0xaa2800, METAL_GOLD);
        fin.rotation.z = s * 0.18;
        mkMesh(gOcta(0.024, 0), 0x5eeeff, s * 0.168, 0.16, 0.04, sw, 0x10a8e0, SPIRIT_GEM);
      }
      mkMesh(gCyl(0.086, 0.072, 0.044, 10), nanoCol, 0, -0.062, 0, sw, nanoEm, SPIRIT_GEM);
      mkMesh(gTorus(0.094, 0.014, 4, 10), 0x5eeeff, 0, -0.058, 0, sw, 0x10a8e0, SPIRIT_GEM).rotation.x = Math.PI / 2;
      mkMesh(gOcta(0.046, 0), 0x5eeeff, 0, 0.08, 0.128, sw, 0x10a8e0, SPIRIT_GEM);
    },
  },
  axe_titan: {
    auraPos: [0, 0.72, 0],
    emit: { guard: [0, 0.45, 0], mid: [0, 0.7, 0.04], tip: [0, 0.96, 0], cast: [0, 0.72, 0.06], alt: [0.28, 0.7, 0], altL: [-0.28, 0.7, 0] },
    build: ({ sw, wc, em }) => {
      const fireCol = wc || 0xff6b2e;
      const fireEm = em || 0xe83810;
      // Twin-bladed Volcanic Titan Greataxe with tapered double-crescent blades & magma core
      mkMesh(gCyl(0.026, 0.029, 0.88, 6), 0x2a2224, 0, 0.34, 0, sw, 0, DARK_IRON);
      mkMesh(gCone(0.044, 0.11, 4), 0xffc63c, 0, -0.11, 0, sw, 0x664400, METAL_GOLD).rotation.x = Math.PI;
      mkMesh(gCone(0.056, 0.18, 4), 0xffc63c, 0, 0.9, 0, sw, 0x664400, METAL_GOLD);
      mkMesh(gTaperedBox(0.14, 0.12, 0.12, 0.1, 0.2), 0x3a3238, 0, 0.7, 0, sw, 0x181014, DARK_IRON);
      mkMesh(gOcta(0.066, 0), fireCol, 0, 0.7, 0.062, sw, fireEm, SPIRIT_GEM);
      for (const s of [-1, 1]) {
        const collar = mkMesh(gTaperedBox(0.08, 0.05, 0.16, 0.036, 0.14), 0xe6b43c, s * 0.11, 0.7, 0, sw, 0x664400, METAL_GOLD);
        collar.rotation.z = -s * Math.PI * 0.5;
        const cheek = mkMesh(gTaperedBox(0.22, 0.046, 0.13, 0.032, 0.32), 0x4b535e, s * 0.19, 0.7, 0, sw, 0x221818, METAL_STEEL);
        cheek.rotation.z = -s * Math.PI * 0.5;
        const edge = mkMesh(gTaperedBox(0.39, 0.014, 0.25, 0.024, 0.09), fireCol, s * 0.3, 0.7, 0, sw, fireEm, SPIRIT_GEM);
        edge.rotation.z = -s * Math.PI * 0.5;
      }
    },
  },
  halberd_sky: {
    auraPos: [0, 0.88, 0],
    emit: { guard: [0, 0.62, 0], mid: [0.08, 0.82, 0], tip: [0, 1.16, 0], cast: [0, 0.96, 0], alt: [0.17, 0.79, 0] },
    build: ({ sw, wc, em }) => {
      const bladeEm = em || 0xd81c24;
      const edgeCol = wc || 0xff4646;
      // Skybreaker Dragon-Crescent Halberd with dragon collar, twin-curve crescent blade & crimson tassel
      mkMesh(gCyl(0.022, 0.026, 1.04, 6), 0x5c1a1e, 0, 0.38, 0, sw, 0, CLOTH_OPTS);
      mkMesh(gCyl(0.035, 0.03, 0.085, 6), 0xffd23a, 0, -0.14, 0, sw, 0x664400, METAL_GOLD);
      mkMesh(gCyl(0.044, 0.033, 0.11, 8), 0xffd23a, 0, 0.86, 0, sw, 0x664400, METAL_GOLD);
      mkMesh(gCone(0.06, 0.28, 4), 0xf2f8ff, 0, 1.04, 0, sw, 0x3a4858, METAL_STEEL);
      mkMesh(gOcta(0.042, 0), edgeCol, 0, 0.88, 0.042, sw, bladeEm, SPIRIT_GEM);
      // Swept crescent moon blade on +X & golden counter-spike on -X
      const crescent = mkMesh(gTaperedBox(0.036, 0.022, 0.12, 0.026, 0.36), 0xe8f2fc, 0.14, 0.78, 0, sw, 0x2c3c4c, METAL_STEEL);
      crescent.rotation.z = -0.35;
      const crescentEdge = mkMesh(gTaperedBox(0.016, 0.012, 0.052, 0.014, 0.34), edgeCol, 0.175, 0.79, 0, sw, bladeEm, SPIRIT_GEM);
      crescentEdge.rotation.z = -0.35;
      mkMesh(gCone(0.034, 0.15, 4), 0xffd23a, -0.095, 0.85, 0, sw, 0x664400, METAL_GOLD).rotation.z = Math.PI * 0.56;
      const tassel = mkMesh(gCone(0.036, 0.19, 6), 0xe0283c, -0.048, 0.72, 0.02, sw, 0x5a0a14, CLOTH_OPTS);
      tassel.rotation.z = -0.15;
    },
  },

  // --- Staves / Scepters / Fans / Tridents / Alchemy / Ritual (2 & 3) ---
  staff_lotus: {
    auraPos: [0, 0.88, 0],
    emit: { guard: [0, 0.68, 0], mid: [0, 0.88, 0], tip: [0, 1.06, 0], cast: [0, 0.96, 0] },
    build: ({ sw, wc, em }) => {
      const orbCol = wc || 0x4aa8ff;
      const orbEm = em || 0x2680ee;
      // Sculpted Immortal Lotus Staff with 4-petal golden calyx & dual spirit halo rings
      mkMesh(gCyl(0.022, 0.027, 0.98, 6), 0x523062, 0, 0.33, 0, sw, 0, CLOTH_OPTS);
      mkMesh(gOcta(0.032, 0), 0xffd23a, 0, -0.16, 0, sw, 0x664400, METAL_GOLD);
      mkMesh(gCyl(0.062, 0.034, 0.09, 8), 0xffd23a, 0, 0.82, 0, sw, 0x664400, METAL_GOLD);
      for (const s of [-1, 1]) {
        const prong = mkMesh(gTaperedBox(0.016, 0.018, 0.03, 0.026, 0.17), 0xffd23a, s * 0.072, 0.91, 0, sw, 0x664400, METAL_GOLD);
        prong.rotation.z = -s * 0.32;
        const prongZ = mkMesh(gTaperedBox(0.016, 0.016, 0.028, 0.024, 0.15), 0xffd23a, 0, 0.9, s * 0.065, sw, 0x664400, METAL_GOLD);
        prongZ.rotation.x = s * 0.3;
      }
      const orb = mkMesh(gOcta(0.092, 0), orbCol, 0, 0.96, 0, sw, orbEm, SPIRIT_GEM);
      orb.castShadow = false;
      const ring = mkMesh(gTorus(0.128, 0.012, 4, 12), 0x80e8ff, 0, 0.96, 0, sw, 0x40b8ff, SPIRIT_GEM);
      ring.rotation.x = Math.PI * 0.35;
      const ring2 = mkMesh(gTorus(0.11, 0.01, 4, 12), 0xffd23a, 0, 0.96, 0, sw, 0x664400, METAL_GOLD);
      ring2.rotation.y = Math.PI * 0.35;
    },
  },
  scepter_loki: {
    auraPos: [0, 0.95, 0],
    emit: { guard: [0, 0.78, 0], mid: [0, 0.96, 0], tip: [0, 1.23, 0], cast: [0, 0.96, 0], alt: [0.115, 1.07, 0], altL: [-0.115, 1.07, 0] },
    build: ({ sw, wc, em }) => {
      const gemCol = wc || 0x64f0ff;
      const gemEm = em || 0x20b8ff;
      // Twin-Horn Golden Dominion Scepter with faceted Mind-Stone core
      mkMesh(gCyl(0.023, 0.025, 0.88, 6), 0xd4a428, 0, 0.32, 0, sw, 0x553d00, METAL_GOLD);
      mkMesh(gOcta(0.034, 0), gemCol, 0, -0.12, 0, sw, gemEm, SPIRIT_GEM);
      mkMesh(gCyl(0.052, 0.03, 0.08, 8), 0xffd23a, 0, 0.78, 0, sw, 0x664400, METAL_GOLD);
      for (const s of [-1, 1]) {
        const lowerHorn = mkMesh(gTaperedBox(0.024, 0.028, 0.034, 0.032, 0.25), 0xffd23a, s * 0.092, 0.9, 0, sw, 0x664400, METAL_GOLD);
        lowerHorn.rotation.z = -s * 0.42;
        const upperBlade = mkMesh(gTaperedBox(0.016, 0.024, 0.028, 0.026, 0.23), 0xffe478, s * 0.115, 1.07, 0, sw, 0x664400, METAL_GOLD);
        upperBlade.rotation.z = s * 0.35;
      }
      mkMesh(gCone(0.034, 0.18, 4), 0xffd23a, 0, 1.16, 0, sw, 0x664400, METAL_GOLD);
      const stone = mkMesh(gOcta(0.088, 0), gemCol, 0, 0.96, 0, sw, gemEm, SPIRIT_GEM);
      stone.castShadow = false;
      mkMesh(gTorus(0.115, 0.009, 4, 12), gemCol, 0, 0.96, 0, sw, gemEm, SPIRIT_GEM).rotation.x = Math.PI * 0.38;
    },
  },
  wand_elder: {
    auraPos: [0, 0.65, 0],
    emit: { guard: [0, 0.14, 0], mid: [0, 0.42, 0], tip: [0, 0.66, 0], cast: [0, 0.65, 0] },
    build: ({ sw, wc, em }) => {
      const sparkCol = wc || 0xc8fbff;
      const sparkEm = em || 0x70e8ff;
      // Sculpted Ancient Elderwood Rune Wand with spiral gold filigree, cradle prongs & dual astral orbit rings
      mkMesh(gCyl(0.014, 0.028, 0.62, 6), 0x4d3420, 0, 0.28, 0, sw, 0, CLOTH_OPTS);
      mkMesh(gCyl(0.032, 0.035, 0.095, 6), 0x362314, 0, 0.02, 0, sw, 0, CLOTH_OPTS);
      mkMesh(gOcta(0.032, 0), 0xd8a842, 0, -0.045, 0, sw, 0x664400, METAL_GOLD);
      mkMesh(gTorus(0.032, 0.008, 4, 8), 0xd8a842, 0, 0.08, 0, sw, 0x664400, METAL_GOLD).rotation.x = Math.PI / 2;
      for (const [yPos, rad] of [
        [0.14, 0.032],
        [0.25, 0.029],
        [0.36, 0.026],
        [0.46, 0.022],
      ]) {
        mkMesh(gIco(rad, 0), 0x5e4028, 0, yPos, 0, sw, 0, CLOTH_OPTS);
        mkMesh(gTorus(rad * 1.06, 0.005, 4, 8), 0xd8a842, 0, yPos + 0.02, 0, sw, 0x553800, METAL_GOLD).rotation.x = Math.PI * 0.44;
      }
      mkMesh(gCyl(0.038, 0.018, 0.055, 8), 0xe6b84c, 0, 0.56, 0, sw, 0x664400, METAL_GOLD);
      for (const s of [-1, 1]) {
        const prong = mkMesh(gTaperedBox(0.012, 0.012, 0.02, 0.018, 0.11), 0xffd24c, s * 0.045, 0.615, 0, sw, 0x664400, METAL_GOLD);
        prong.rotation.z = -s * 0.32;
      }
      const spark = mkMesh(gOcta(0.062, 0), sparkCol, 0, 0.635, 0, sw, sparkEm, SPIRIT_GEM);
      spark.castShadow = false;
      mkMesh(gTorus(0.09, 0.008, 4, 12), sparkCol, 0, 0.635, 0, sw, sparkEm, SPIRIT_GEM).rotation.x = Math.PI * 0.3;
      mkMesh(gTorus(0.074, 0.006, 4, 12), 0xffd24c, 0, 0.635, 0, sw, 0x664400, METAL_GOLD).rotation.y = Math.PI * 0.35;
    },
  },
  fan_phoenix: {
    auraPos: [0, 0.56, 0],
    emit: { guard: [0, 0.24, 0.03], mid: [0, 0.48, 0], tip: [0, 0.68, 0], cast: [0, 0.65, 0], alt: [0.26, 0.5, 0], altL: [-0.26, 0.5, 0] },
    build: ({ sw, wc, em }) => {
      const fireCol = wc || 0xff4c24;
      const fireEm = em || 0x9c2008;
      // Immortal Vermilion Phoenix Plume Fan with gilded spine ribs & blazing ember core
      mkMesh(gCyl(0.021, 0.025, 0.24, 6), 0x662218, 0, 0.04, 0, sw, 0, CLOTH_OPTS);
      mkMesh(gOcta(0.028, 0), 0xffd23a, 0, -0.09, 0, sw, 0x664400, METAL_GOLD);
      mkMesh(gCyl(0.045, 0.028, 0.065, 8), 0xffcf48, 0, 0.19, 0, sw, 0x664400, METAL_GOLD);
      mkMesh(gOcta(0.048, 0), fireCol, 0, 0.24, 0.03, sw, fireEm, SPIRIT_GEM);
      for (let i = -3; i <= 3; i++) {
        const ang = i * 0.255;
        const len = 0.44 - Math.abs(i) * 0.024;
        const cx = Math.sin(ang) * (len * 0.52);
        const cy = 0.23 + Math.cos(ang) * (len * 0.52);
        const rib = mkMesh(
          gTaperedBox(0.076, 0.018, 0.02, 0.014, len),
          i % 2 === 0 ? fireCol : 0xff922e,
          cx,
          cy,
          i * 0.004,
          sw,
          fireEm,
          CLOTH_OPTS
        );
        rib.rotation.z = -ang;
        const spine = mkMesh(gCyl(0.006, 0.008, len * 0.9, 4), 0xffd866, cx, cy, i * 0.004 + 0.008, sw, 0x664400, METAL_GOLD);
        spine.rotation.z = -ang;
        const tip = mkMesh(gCone(0.03, 0.088, 4), 0xffe478, Math.sin(ang) * (len + 0.02), 0.23 + Math.cos(ang) * (len + 0.02), i * 0.004, sw, 0xffaa20, SPIRIT_GEM);
        tip.rotation.z = -ang;
      }
    },
  },
  trident_abyss: {
    auraPos: [0, 0.94, 0],
    emit: { guard: [0, 0.78, 0], mid: [0, 0.92, 0], tip: [0, 1.21, 0], cast: [0, 0.86, 0.03], alt: [0.16, 1.12, 0], altL: [-0.16, 1.12, 0] },
    build: ({ sw, wc, em }) => {
      const seaCol = wc || 0x4ae8ff;
      const seaEm = em || 0x10a8e8;
      // Abyssal Sea-Dragon Trident with swept barbed outer tines & glowing sea-pearl
      mkMesh(gCyl(0.022, 0.026, 0.88, 6), 0x18526a, 0, 0.3, 0, sw, 0x0c2838, METAL_STEEL);
      mkMesh(gCone(0.034, 0.1, 4), 0xffd23a, 0, -0.15, 0, sw, 0x664400, METAL_GOLD).rotation.x = Math.PI;
      mkMesh(gCyl(0.046, 0.032, 0.075, 8), 0xffd23a, 0, 0.74, 0, sw, 0x664400, METAL_GOLD);
      mkMesh(gTaperedBox(0.34, 0.05, 0.2, 0.046, 0.058), 0xffd23a, 0, 0.78, 0, sw, 0x664400, METAL_GOLD);
      mkMesh(gOcta(0.072, 0), seaCol, 0, 0.84, 0.022, sw, seaEm, SPIRIT_GEM);
      mkMesh(gCyl(0.019, 0.023, 0.24, 6), 0x8ef2ff, 0, 0.94, 0, sw, 0x20a0e0, METAL_STEEL);
      mkMesh(gCone(0.046, 0.2, 4), 0xe2fcff, 0, 1.13, 0, sw, 0x40c8ff, SPIRIT_GEM);
      for (const s of [-1, 1]) {
        const elbow = mkMesh(gCyl(0.016, 0.02, 0.1, 5), 0xffd23a, s * 0.145, 0.8, 0, sw, 0x664400, METAL_GOLD);
        elbow.rotation.z = -s * 0.45;
        const arm = mkMesh(gCyl(0.015, 0.019, 0.23, 5), seaCol, s * 0.152, 0.91, 0, sw, seaEm, METAL_STEEL);
        arm.rotation.z = -s * 0.08;
        const tip = mkMesh(gCone(0.034, 0.15, 4), 0xc8f8ff, s * 0.162, 1.07, 0, sw, 0x30b8ff, SPIRIT_GEM);
        tip.rotation.z = -s * 0.08;
      }
    },
  },
  wand_life: {
    auraPos: [0, 0.42, 0.04],
    emit: { guard: [0, 0.14, 0], mid: [0.015, 0.32, 0.02], tip: [0.015, 0.49, 0.04], cast: [0.015, 0.42, 0.06] },
    build: ({ sw, wc, em }) => {
      const bloomCol = wc || 0x80ffbe;
      const bloomEm = em || 0x30e088;
      // Living Jade-Willow Healing Branch with twin jade leaves, pink lotus buds & radiant dewdrop core
      const b1 = mkMesh(gCyl(0.018, 0.026, 0.24, 6), 0x4b351e, 0, 0.08, 0, sw, 0, CLOTH_OPTS);
      b1.rotation.z = -0.08;
      const b2 = mkMesh(gCyl(0.014, 0.018, 0.22, 6), 0x3b6e4e, 0.025, 0.26, 0.01, sw, 0x103820, CLOTH_OPTS);
      b2.rotation.z = 0.22;
      const b3 = mkMesh(gCyl(0.01, 0.014, 0.18, 5), 0x489a6a, -0.015, 0.41, 0.02, sw, 0x185834, CLOTH_OPTS);
      b3.rotation.z = -0.26;
      for (const [lx, ly, rz, col] of [
        [0.058, 0.24, -0.65, 0x5ae088],
        [-0.05, 0.34, 0.72, 0x6ef29c],
        [0.05, 0.44, -0.58, 0xff94cc],
      ] as [number, number, number, number][]) {
        const leaf = mkMesh(gCone(0.034, 0.11, 4), col, lx, ly, 0.02, sw, dimColor(col), CLOTH_OPTS);
        leaf.rotation.z = rz;
      }
      mkMesh(gTorus(0.056, 0.01, 4, 10), 0xffd23a, 0.015, 0.49, 0.025, sw, 0x664400, METAL_GOLD).rotation.x = Math.PI * 0.4;
      const bloom = mkMesh(gOcta(0.062, 0), bloomCol, 0.015, 0.41, 0.045, sw, bloomEm, SPIRIT_GEM);
      bloom.castShadow = false;
    },
  },
  gourd_jade: {
    auraPos: [0, 0.24, 0.06],
    emit: { guard: [0, 0.16, 0.03], mid: [0, 0.3, 0.03], tip: [0, 0.47, 0.03], cast: [0, 0.45, 0.03] },
    build: ({ sw, wc, em }) => {
      const vaporCol = wc || 0xff92d8;
      const vaporEm = em || 0xe848a8;
      // Celestial Jade-Gold Elixir Gourd with silk waist sash, rune bands & luminous spirit vapor pearl
      mkMesh(gGourd(1.2), 0x389c78, 0, 0.16, 0.03, sw, 0x124834, { tex: 'none', roughness: 0.25, metalness: 0.24 });
      mkMesh(gTorus(0.112, 0.018, 5, 12), 0xffcf48, 0, 0.23, 0.03, sw, 0x664400, METAL_GOLD).rotation.x = Math.PI / 2;
      mkMesh(gTorus(0.148, 0.016, 5, 12), 0xffcf48, 0, 0.06, 0.03, sw, 0x664400, METAL_GOLD).rotation.x = Math.PI / 2;
      mkMesh(gTaperedBox(0.16, 0.034, 0.17, 0.038, 0.028), 0xd83254, 0, 0.23, 0.03, sw, 0x601020, CLOTH_OPTS);
      mkMesh(gTaperedBox(0.024, 0.024, 0.044, 0.024, 0.17), 0xd83254, 0.098, 0.14, 0.03, sw, 0x601020, CLOTH_OPTS).rotation.z = 0.24;
      mkMesh(gCyl(0.032, 0.036, 0.065, 6), 0x84542d, 0, 0.36, 0.03, sw, 0, CLOTH_OPTS);
      const vapor = mkMesh(gOcta(0.06, 0), vaporCol, 0, 0.445, 0.03, sw, vaporEm, SPIRIT_GEM);
      vapor.castShadow = false;
      mkMesh(gTorus(0.088, 0.008, 4, 12), 0x6effc8, 0, 0.44, 0.03, sw, 0x20d088, SPIRIT_GEM).rotation.x = Math.PI * 0.35;
    },
  },
  censer_lotus: {
    auraPos: [0.14, 0.36, 0.04],
    emit: { guard: [0, 0.25, 0], mid: [0.14, 0.27, 0], tip: [0.14, 0.4, 0], cast: [0.14, 0.31, 0.02] },
    build: ({ sw, wc, em }) => {
      const fireCol = wc || 0x68ffbe;
      const fireEm = em || 0x20dc88;
      // Handheld Crane-Hook Ritual Lotus Incense Censer
      mkMesh(gCyl(0.02, 0.025, 0.38, 6), 0x4c2e18, 0, 0.1, 0, sw, 0, CLOTH_OPTS);
      mkMesh(gCyl(0.035, 0.028, 0.055, 6), 0xffd23a, 0, 0.3, 0, sw, 0x664400, METAL_GOLD);
      const arm = mkMesh(gCyl(0.016, 0.018, 0.185, 6), 0xffd23a, 0.065, 0.39, 0, sw, 0x664400, METAL_GOLD);
      arm.rotation.z = -0.82;
      mkMesh(gCyl(0.01, 0.01, 0.115, 5), 0xffd23a, 0.14, 0.38, 0, sw, 0x664400, METAL_GOLD);
      mkMesh(gCyl(0.114, 0.072, 0.125, 8), 0xe6b43c, 0.14, 0.25, 0, sw, 0x664400, METAL_GOLD);
      mkMesh(gCone(0.104, 0.105, 8), 0xd8a228, 0.14, 0.355, 0, sw, 0x664400, METAL_GOLD);
      mkMesh(gTorus(0.112, 0.014, 4, 10), 0xff8ad4, 0.14, 0.28, 0, sw, 0xd04098, SPIRIT_GEM).rotation.x = Math.PI / 2;
      const flame = mkMesh(gOcta(0.062, 0), fireCol, 0.14, 0.275, 0, sw, fireEm, SPIRIT_GEM);
      flame.castShadow = false;
    },
  },
  bell_spirit: {
    auraPos: [0, 0.54, 0],
    emit: { guard: [0, 0.39, 0], mid: [0, 0.56, 0], tip: [0, 0.74, 0], cast: [0, 0.44, 0] },
    build: ({ sw, wc, em }) => {
      const bellCol = wc || 0x7effc8;
      const bellEm = em || 0x28c880;
      // Soul-Resonance Bronze-Gold Spirit Bell on a rune wand with dual halo rings
      mkMesh(gCyl(0.02, 0.025, 0.46, 6), 0x52321c, 0, 0.14, 0, sw, 0, CLOTH_OPTS);
      mkMesh(gCyl(0.04, 0.026, 0.065, 8), 0xffd23a, 0, 0.39, 0, sw, 0x664400, METAL_GOLD);
      mkMesh(gTorus(0.165, 0.014, 4, 16), 0xffd23a, 0, 0.56, 0, sw, 0x664400, METAL_GOLD);
      mkMesh(gTorus(0.195, 0.008, 4, 14), bellCol, 0, 0.56, 0, sw, bellEm, SPIRIT_GEM).rotation.y = Math.PI * 0.25;
      mkMesh(gOcta(0.038, 0), bellCol, 0, 0.745, 0, sw, bellEm, SPIRIT_GEM);
      mkMesh(gCone(0.108, 0.21, 10), 0xf0be48, 0, 0.56, 0, sw, 0x664400, METAL_GOLD);
      mkMesh(gTorus(0.106, 0.015, 4, 12), 0xffe478, 0, 0.46, 0, sw, 0x775200, METAL_GOLD).rotation.x = Math.PI / 2;
      mkMesh(gOcta(0.045, 0), 0xfff088, 0, 0.44, 0, sw, 0xffcc28, SPIRIT_GEM);
    },
  },
  scroll_alchemy: {
    auraPos: [0, 0.54, 0.04],
    emit: { guard: [0, 0.28, 0], mid: [0, 0.52, 0.04], tip: [0, 0.71, 0.02], cast: [0, 0.52, 0.05] },
    build: ({ sw, wc, em }) => {
      const sigCol = wc || 0x6aff9c;
      const sigEm = em || 0x20e070;
      // Unfurled Immortal Dao-Alchemy Scroll with carved jade rollers & glowing sigil core
      mkMesh(gCyl(0.02, 0.023, 0.34, 6), 0x2a664c, 0, 0.1, 0, sw, 0, CLOTH_OPTS);
      mkMesh(gCyl(0.035, 0.026, 0.055, 8), 0xffd23a, 0, 0.28, 0, sw, 0x664400, METAL_GOLD);
      mkMesh(gBox(0.32, 0.38, 0.022), 0xeafae0, 0, 0.52, 0.01, sw, 0x20683c, CLOTH_OPTS);
      for (const sx of [-0.16, 0.16]) {
        mkMesh(gBox(0.022, 0.38, 0.028), 0xd4a438, sx, 0.52, 0.012, sw, 0x664400, METAL_GOLD);
      }
      for (const yPos of [0.33, 0.71]) {
        const roller = mkMesh(gCyl(0.025, 0.025, 0.42, 8), 0xffcf48, 0, yPos, 0.015, sw, 0x664400, METAL_GOLD);
        roller.rotation.z = Math.PI / 2;
      }
      mkMesh(gOcta(0.074, 0), sigCol, 0, 0.52, 0.038, sw, sigEm, SPIRIT_GEM);
      mkMesh(gTorus(0.115, 0.01, 4, 14), 0xffd23a, 0, 0.52, 0.034, sw, 0x664400, METAL_GOLD);
    },
  },

  // --- Bows / Crossbows / Bagua / Chakrams (4) ---
  bow_runic: {
    auraPos: [0, 0.04, 0.04],
    emit: { guard: [0, 0, 0.04], mid: [0, 0.03, 0.14], tip: [0, 0.03, 0.36], cast: [0, 0.03, 0.36] },
    build: ({ sw, wc, em }) => {
      const arrowCol = wc || 0xffb830;
      const arrowEm = em || 0xe08010;
      // Sculpted Golden Recurve Spirit Bow with rune limb tips, bowstring & radiant fletched arrow
      mkMesh(gCyl(0.026, 0.026, 0.22, 6), 0x5a3a1a, 0, 0, 0, sw, 0, CLOTH_OPTS);
      mkMesh(gTaperedBox(0.054, 0.18, 0.062, 0.2, 0.068), 0x4e2d18, 0, 0, 0.035, sw, 0, CLOTH_OPTS);
      const bowR = 0.438;
      const bowArc = 2.101;
      const bowFrame = mkMesh(gTorus(bowR, 0.026, 4, 14, bowArc), 0xd99f26, 0, 0, -0.398, sw, 0x664400, METAL_GOLD);
      bowFrame.rotation.z = -bowArc * 0.5;
      bowFrame.rotation.y = -Math.PI * 0.5;
      for (const s of [-1, 1]) {
        mkMesh(gOcta(0.032, 0), 0xffcf55, 0, s * 0.38, -0.18, sw, 0xaa6c10, METAL_GOLD);
        mkMesh(gOcta(0.02, 0), 0x60e8ff, 0, s * 0.25, -0.02, sw, 0x1090cc, SPIRIT_GEM);
      }
      mkMesh(gOcta(0.042, 0), 0x60e8ff, 0, 0.06, 0.078, sw, 0x1090cc, SPIRIT_GEM);
      mkMesh(gCyl(0.01, 0.01, 0.76, 4), 0xffcf55, 0, 0, -0.18, sw, 0xffaa00, SPIRIT_GEM);
      // Fletched glowing spirit arrow along +Z
      const bolt = mkMesh(gCyl(0.014, 0.014, 0.48, 5), arrowCol, 0, 0.03, 0.06, sw, arrowEm, SPIRIT_GEM);
      bolt.rotation.x = Math.PI / 2;
      mkMesh(gCone(0.042, 0.12, 4), 0xfff099, 0, 0.03, 0.34, sw, 0xffcc20, SPIRIT_GEM).rotation.x = Math.PI / 2;
      mkMesh(gBox(0.056, 0.008, 0.07), 0x60e8ff, 0, 0.03, -0.15, sw, 0x1090cc, SPIRIT_GEM);
    },
  },
  crossbow_dragon: {
    auraPos: [0, 0.32, 0.38],
    emit: { guard: [0, 0.26, 0.16], mid: [0, 0.305, 0.38], tip: [0, 0.305, 0.6], cast: [0, 0.305, 0.6], alt: [0.34, 0.26, 0.28], altL: [-0.34, 0.26, 0.28] },
    build: ({ sw, wc, em }) => {
      const boltCol = wc || 0x70f0ff;
      const boltEm = em || 0x20c8ff;
      // Repeating Dragon-Prodded Crossbow with rotary drum, swept limbs & energy rail
      mkMesh(gCyl(0.023, 0.025, 0.2, 6), 0x3b2618, 0, 0.05, 0, sw, 0, CLOTH_OPTS);
      mkMesh(gTaperedBox(0.08, 0.08, 0.07, 0.06, 0.56), 0x26303e, 0, 0.26, 0.16, sw, 0x101824, DARK_IRON).rotation.x = Math.PI / 2;
      const mag = mkMesh(gCyl(0.058, 0.058, 0.145, 8), 0xd8a83c, 0, 0.355, 0.08, sw, 0x664400, METAL_GOLD);
      mag.rotation.x = Math.PI / 2;
      for (const s of [-1, 1]) {
        const limb = mkMesh(gTaperedBox(0.034, 0.044, 0.05, 0.054, 0.35), 0xffc948, s * 0.18, 0.26, 0.36, sw, 0x664400, METAL_GOLD);
        limb.rotation.z = -s * Math.PI * 0.5;
        limb.rotation.y = -s * 0.35;
        mkMesh(gOcta(0.03, 0), boltCol, s * 0.345, 0.26, 0.28, sw, boltEm, SPIRIT_GEM);
      }
      const bolt = mkMesh(gCyl(0.015, 0.015, 0.52, 5), boltCol, 0, 0.305, 0.26, sw, boltEm, SPIRIT_GEM);
      bolt.rotation.x = Math.PI / 2;
      mkMesh(gCone(0.044, 0.13, 4), 0xe6feff, 0, 0.305, 0.55, sw, boltEm, SPIRIT_GEM).rotation.x = Math.PI / 2;
    },
  },
  compass_bagua: {
    auraPos: [0, 0.52, 0.08],
    emit: { guard: [0, 0.25, 0], mid: [0, 0.52, 0.04], tip: [0, 0.74, 0.02], cast: [0, 0.52, 0.07] },
    build: ({ sw, wc, em }) => {
      const coreCol = wc || 0xffe266;
      const coreEm = em || 0xffaa18;
      // Celestial Octagonal Bagua Array Astrolabe with eight trigram markers & dual astral rings
      mkMesh(gCyl(0.02, 0.024, 0.32, 6), 0x3b2a1c, 0, 0.08, 0, sw, 0, CLOTH_OPTS);
      mkMesh(gCyl(0.038, 0.026, 0.055, 8), 0xffd23a, 0, 0.25, 0, sw, 0x664400, METAL_GOLD);
      const plate = mkMesh(gCyl(0.245, 0.245, 0.036, 8), 0xe6b438, 0, 0.52, 0.02, sw, 0x664400, METAL_GOLD);
      plate.rotation.x = Math.PI / 2;
      const inner = mkMesh(gCyl(0.185, 0.185, 0.044, 8), 0x142230, 0, 0.52, 0.02, sw, 0x0a1420, DARK_IRON);
      inner.rotation.x = Math.PI / 2;
      for (let k = 0; k < 8; k++) {
        const a = (k * Math.PI) / 4;
        const tick = mkMesh(gBox(0.034, 0.016, 0.052), 0xffe478, Math.cos(a) * 0.208, 0.52 + Math.sin(a) * 0.208, 0.02, sw, 0x886200, METAL_GOLD);
        tick.rotation.z = a;
      }
      mkMesh(gTorus(0.13, 0.012, 4, 14), 0xffd23a, 0, 0.52, 0.048, sw, 0x664400, METAL_GOLD);
      mkMesh(gTorus(0.088, 0.008, 4, 12), coreCol, 0, 0.52, 0.052, sw, coreEm, SPIRIT_GEM);
      mkMesh(gOcta(0.068, 0), coreCol, 0, 0.52, 0.058, sw, coreEm, SPIRIT_GEM);
    },
  },
  chakram_star: {
    auraPos: [0, -0.05, 0.12],
    emit: { guard: [0, 0.14, 0], mid: [0, -0.04, 0.08], tip: [0, -0.08, 0.22], cast: [0, -0.05, 0.16], alt: [0.18, -0.04, 0.1], altL: [-0.18, -0.04, 0.1] },
    build: ({ sw, wc, em }) => {
      const starCol = wc || 0xc288ff;
      const starEm = em || 0x8638ff;
      // Forearm cuff + cleanly aligned Bladed Astral Starlight Chakram disc
      mkMesh(gCyl(0.146, 0.132, 0.26, 8), 0x3b2668, 0, 0.16, 0, sw, 0x1c1038, METAL_STEEL);
      mkMesh(gCyl(0.154, 0.142, 0.072, 8), 0xffcf48, 0, 0.26, 0, sw, 0x664400, METAL_GOLD);
      const disc = grp(sw, 0, -0.04, 0.08);
      disc.rotation.x = Math.PI * 0.35;
      mkMesh(gTorus(0.182, 0.022, 4, 16), 0xe6b842, 0, 0, 0, disc, 0x664400, METAL_GOLD);
      mkMesh(gTorus(0.138, 0.014, 4, 14), starCol, 0, 0, 0, disc, starEm, SPIRIT_GEM);
      for (let k = 0; k < 6; k++) {
        const a = (k * Math.PI) / 3;
        const blade = mkMesh(gCone(0.038, 0.13, 4), 0xf4f8ff, Math.cos(a) * 0.23, Math.sin(a) * 0.23, 0, disc, 0x6a44b8, METAL_STEEL);
        blade.rotation.z = a - Math.PI * 0.5;
        mkMesh(gOcta(0.018, 0), starCol, Math.cos(a) * 0.182, Math.sin(a) * 0.182, 0.016, disc, starEm, SPIRIT_GEM);
      }
      mkMesh(gOcta(0.058, 0), starCol, 0, 0, 0, disc, starEm, SPIRIT_GEM);
    },
  },
  // --- Artisan / Mechanic (5): Antique Robots & Vintage Launchers ---
  launcher_rust: {
    auraPos: [0, 0.26, 0.42],
    emit: { guard: [0, 0.25, 0.12], mid: [0, 0.25, 0.3], tip: [0, 0.25, 0.49], cast: [0, 0.25, 0.49] },
    build: ({ sw, wc, em }) => {
      const coalCol = wc || 0xff8c2e;
      const coalEm = em || 0xe85a10;
      // Heavy Forge-Master Brass & Dark-Iron Spirit Cannon with pressure tank, glowing heat coils & muzzle flare
      mkMesh(gCyl(0.025, 0.028, 0.2, 6), 0x4e301a, 0, 0.04, 0, sw, 0, CLOTH_OPTS);
      mkMesh(gBox(0.086, 0.082, 0.22), 0x5a3c28, 0, 0.16, 0.02, sw, 0x1a1008, METAL_STEEL);
      const body = mkMesh(gCyl(0.082, 0.09, 0.45, 8), 0x4d3a2c, 0, 0.25, 0.12, sw, 0x22140c, METAL_STEEL);
      body.rotation.x = Math.PI / 2;
      for (const zPos of [-0.05, 0.12, 0.29]) {
        const ring = mkMesh(gCyl(0.096, 0.096, 0.04, 8), zPos === 0.12 ? 0xd4a242 : 0x3b424c, 0, 0.25, zPos, sw, 0x3a2810, METAL_GOLD);
        ring.rotation.x = Math.PI / 2;
      }
      // Side heat-coil rails + glowing furnace chamber
      for (const s of [-1, 1]) {
        const rail = mkMesh(gBox(0.024, 0.03, 0.38), 0xd4a242, s * 0.086, 0.25, 0.18, sw, 0x553800, METAL_GOLD);
        rail.castShadow = false;
        mkMesh(gOcta(0.024, 0), coalCol, s * 0.096, 0.25, 0.22, sw, coalEm, SPIRIT_GEM);
      }
      const muzzle = mkMesh(gCyl(0.118, 0.08, 0.16, 8), 0xd8a644, 0, 0.25, 0.4, sw, 0x4a320c, METAL_GOLD);
      muzzle.rotation.x = Math.PI / 2;
      mkMesh(gTorus(0.106, 0.014, 4, 12), coalCol, 0, 0.25, 0.475, sw, coalEm, SPIRIT_GEM);
      mkMesh(gOcta(0.056, 0), coalCol, 0, 0.25, 0.455, sw, coalEm, SPIRIT_GEM);
      const pipe = mkMesh(gCyl(0.024, 0.028, 0.19, 6), 0x8a5c3a, 0, 0.37, -0.06, sw, 0, METAL_STEEL);
      pipe.rotation.x = -0.35;
      mkMesh(gTorus(0.028, 0.008, 4, 8), 0xffb848, 0, 0.45, -0.1, sw, 0xe07818, METAL_GOLD).rotation.x = Math.PI * 0.35;
    },
  },
  bot_clockwork: {
    auraPos: [0, 0.44, 0.12],
    emit: { guard: [0, 0.28, 0], mid: [0, 0.29, 0.12], tip: [0.155, 0.29, 0.21], cast: [0.155, 0.29, 0.21], alt: [0.155, 0.29, 0.21], altL: [-0.155, 0.29, 0.21] },
    build: ({ sw, wc, em }) => {
      const coreCol = wc || 0x5ef0d4;
      const coreEm = em || 0x18c4a8;
      // Brass & Verdigris Clockwork Spirit Automaton with shoulder pauldrons & orbiting Rune Wheel
      mkMesh(gCyl(0.023, 0.025, 0.16, 6), 0x4e301a, 0, 0.03, 0, sw, 0, CLOTH_OPTS);
      mkMesh(gCyl(0.125, 0.078, 0.05, 8), 0xa8823c, 0, 0.14, 0, sw, 0x44300c, METAL_GOLD);
      mkMesh(gBox(0.245, 0.225, 0.185), 0x466d60, 0, 0.28, 0, sw, 0x162c24, METAL_STEEL);
      mkMesh(gBox(0.264, 0.048, 0.204), 0xc49440, 0, 0.21, 0, sw, 0x4a340e, METAL_GOLD);
      const gear = mkMesh(gCyl(0.072, 0.072, 0.028, 8), 0xe6b848, 0, 0.29, 0.098, sw, 0x664400, METAL_GOLD);
      gear.rotation.x = Math.PI / 2;
      mkMesh(gOcta(0.05, 0), coreCol, 0, 0.29, 0.12, sw, coreEm, SPIRIT_GEM);
      const head = mkMesh(gBox(0.185, 0.145, 0.165), 0xb48a3e, 0, 0.47, 0.01, sw, 0x3c280c, METAL_GOLD);
      head.rotation.z = 0.04;
      mkMesh(gTorus(0.12, 0.008, 4, 12), coreCol, 0, 0.47, -0.09, sw, coreEm, SPIRIT_GEM);
      const eyeL = mkMesh(gCyl(0.036, 0.036, 0.03, 8), 0x72f6ff, -0.044, 0.48, 0.094, sw, 0x20d0ff, SPIRIT_GEM);
      eyeL.rotation.x = Math.PI / 2;
      const eyeR = mkMesh(gCyl(0.026, 0.026, 0.028, 8), 0xffb844, 0.046, 0.46, 0.094, sw, 0xe87818, SPIRIT_GEM);
      eyeR.rotation.x = Math.PI / 2;
      const ant = mkMesh(gCyl(0.008, 0.012, 0.14, 5), 0x8c5234, -0.04, 0.6, -0.01, sw, 0, METAL_GOLD);
      ant.rotation.z = 0.18;
      mkMesh(gIco(0.026, 0), 0xff8c32, -0.055, 0.67, -0.01, sw, 0xe85a10, SPIRIT_GEM);
      const stem = mkMesh(gCyl(0.014, 0.014, 0.1, 6), 0xd8a842, 0, 0.29, -0.12, sw, 0x664400, METAL_GOLD);
      stem.rotation.x = Math.PI / 2;
      mkMesh(gTorus(0.042, 0.011, 4, 8), 0xe6b84c, 0, 0.33, -0.165, sw, 0x664400, METAL_GOLD).rotation.y = Math.PI / 2;
      mkMesh(gTorus(0.042, 0.011, 4, 8), 0xe6b84c, 0, 0.25, -0.165, sw, 0x664400, METAL_GOLD).rotation.y = Math.PI / 2;
      for (const s of [-1, 1]) {
        mkMesh(gTaperedBox(0.072, 0.088, 0.082, 0.098, 0.058), 0xc8983c, s * 0.155, 0.37, 0.01, sw, 0x553800, METAL_GOLD);
        const arm = mkMesh(gCyl(0.032, 0.036, 0.18, 6), 0x6a503a, s * 0.155, 0.29, 0.07, sw, 0, METAL_STEEL);
        arm.rotation.x = Math.PI / 2;
        const nozzle = mkMesh(gCyl(0.026, 0.034, 0.058, 6), 0xe6b848, s * 0.155, 0.29, 0.175, sw, 0x664400, METAL_GOLD);
        nozzle.rotation.x = Math.PI / 2;
        mkMesh(gOcta(0.022, 0), coreCol, s * 0.155, 0.29, 0.206, sw, coreEm, SPIRIT_GEM);
      }
    },
  },
  bot_scrap: {
    auraPos: [0, 0.42, 0.12],
    emit: { guard: [0, 0.28, 0], mid: [-0.065, 0.29, 0.1], tip: [0.155, 0.28, 0.23], cast: [0.155, 0.28, 0.23], alt: [-0.065, 0.29, 0.1], altL: [-0.155, 0.27, 0.22] },
    build: ({ sw, wc, em }) => {
      const coreCol = wc || 0x68f49c;
      const coreEm = em || 0x20c868;
      // Riveted Heavy Forge-Sentinel Automaton with armored visor, furnace core & twin pulse pods
      mkMesh(gCyl(0.023, 0.025, 0.16, 6), 0x4e301a, 0, 0.03, 0, sw, 0, CLOTH_OPTS);
      mkMesh(gBox(0.18, 0.044, 0.15), 0x525860, 0, 0.14, 0, sw, 0, METAL_STEEL);
      mkMesh(gBox(0.25, 0.23, 0.19), 0x40454c, 0, 0.28, 0, sw, 0x161a1e, METAL_STEEL);
      const patch = mkMesh(gBox(0.15, 0.12, 0.026), 0xb87c38, 0.04, 0.27, 0.095, sw, 0x4a3010, METAL_GOLD);
      patch.rotation.z = -0.14;
      mkMesh(gCyl(0.038, 0.038, 0.14, 6), coreCol, -0.065, 0.29, 0.098, sw, coreEm, SPIRIT_GEM);
      mkMesh(gCyl(0.098, 0.108, 0.155, 8), 0x5c646e, 0, 0.47, 0, sw, 0x1c2228, METAL_STEEL);
      mkMesh(gCyl(0.112, 0.112, 0.034, 8), 0xb88438, 0, 0.54, 0, sw, 0x553800, METAL_GOLD);
      const visor = mkMesh(gCyl(0.048, 0.048, 0.034, 8), coreCol, 0, 0.47, 0.098, sw, coreEm, SPIRIT_GEM);
      visor.rotation.x = Math.PI / 2;
      const exh = mkMesh(gCyl(0.022, 0.026, 0.23, 6), 0x6e4a32, -0.07, 0.41, -0.11, sw, 0, METAL_STEEL);
      exh.rotation.x = -0.32;
      const exhR = mkMesh(gCyl(0.02, 0.024, 0.21, 6), 0x6e4a32, 0.07, 0.4, -0.11, sw, 0, METAL_STEEL);
      exhR.rotation.x = -0.32;
      const armL = mkMesh(gBox(0.058, 0.058, 0.21), 0x7a5638, -0.155, 0.28, 0.08, sw, 0, METAL_STEEL);
      armL.rotation.x = 0.08;
      mkMesh(gBox(0.095, 0.032, 0.074), 0xd4a240, -0.155, 0.27, 0.205, sw, 0x4a320c, METAL_GOLD);
      const armR = mkMesh(gCyl(0.035, 0.039, 0.22, 6), 0x4f7868, 0.155, 0.28, 0.08, sw, 0, METAL_STEEL);
      armR.rotation.x = Math.PI / 2;
      mkMesh(gOcta(0.032, 0), coreCol, 0.155, 0.28, 0.212, sw, coreEm, SPIRIT_GEM);
    },
  },
  launcher_gatling: {
    auraPos: [0, 0.26, 0.48],
    emit: { guard: [0, 0.25, 0.1], mid: [0, 0.252, 0.35], tip: [0, 0.252, 0.56], cast: [0, 0.252, 0.56], alt: [0.034, 0.285, 0.55], altL: [-0.034, 0.22, 0.55] },
    build: ({ sw, wc, em }) => {
      const muzCol = wc || 0xffb844;
      const muzEm = em || 0xe88018;
      // 4-Barrel Brass & Iron Clockwork Spirit Gatling (+Z)
      mkMesh(gCyl(0.024, 0.026, 0.2, 6), 0x4e301a, 0, 0.04, 0, sw, 0, CLOTH_OPTS);
      mkMesh(gBox(0.11, 0.11, 0.24), 0x5c3e26, 0, 0.24, -0.02, sw, 0, CLOTH_OPTS);
      const flywheel = mkMesh(gCyl(0.09, 0.09, 0.03, 10), 0xc49438, 0.08, 0.24, 0.02, sw, 0x52380c, METAL_GOLD);
      flywheel.rotation.z = Math.PI / 2;
      for (const [bx, by] of [
        [-0.032, 0.285],
        [0.032, 0.285],
        [-0.032, 0.22],
        [0.032, 0.22],
      ]) {
        const b = mkMesh(gCyl(0.02, 0.022, 0.46, 6), 0x4b535e, bx, by, 0.3, sw, 0x161c22, METAL_STEEL);
        b.rotation.x = Math.PI / 2;
      }
      for (const zClamp of [0.18, 0.36, 0.49]) {
        const clamp = mkMesh(gCyl(0.07, 0.07, 0.036, 8), zClamp === 0.49 ? 0xc48c36 : 0x7c4a2e, 0, 0.252, zClamp, sw, 0x3a240e, METAL_GOLD);
        clamp.rotation.x = Math.PI / 2;
      }
      mkMesh(gOcta(0.044, 0), muzCol, 0, 0.252, 0.545, sw, muzEm, SPIRIT_GEM);
    },
  },
  launcher_mortar: {
    auraPos: [0, 0.3, 0.44],
    emit: { guard: [0, 0.28, 0.1], mid: [0, 0.28, 0.3], tip: [0, 0.28, 0.48], cast: [0, 0.28, 0.48] },
    build: ({ sw, wc, em }) => {
      const shellCol = wc || 0xff6e2e;
      const shellEm = em || 0xe84210;
      // Heavy Tarnished-Bronze Siege Bombard Cannon (+Z)
      mkMesh(gCyl(0.026, 0.028, 0.2, 6), 0x4a2c16, 0, 0.04, 0, sw, 0, CLOTH_OPTS);
      mkMesh(gBox(0.14, 0.075, 0.32), 0x583c24, 0, 0.16, 0.06, sw, 0, CLOTH_OPTS);
      const breech = mkMesh(gCyl(0.108, 0.095, 0.26, 10), 0x6e4a34, 0, 0.28, 0.02, sw, 0x26160c, METAL_STEEL);
      breech.rotation.x = Math.PI / 2;
      const bore = mkMesh(gCyl(0.122, 0.105, 0.28, 10), 0x8e6432, 0, 0.28, 0.27, sw, 0x38240c, METAL_GOLD);
      bore.rotation.x = Math.PI / 2;
      for (const zHoop of [-0.08, 0.12, 0.36]) {
        mkMesh(gTorus(0.116, 0.018, 4, 10), 0x3e444c, 0, 0.28, zHoop, sw, 0x14181e, DARK_IRON);
      }
      mkMesh(gTorus(0.12, 0.022, 5, 12), 0xd4a23c, 0, 0.28, 0.415, sw, 0x664400, METAL_GOLD);
      mkMesh(gIco(0.076, 0), shellCol, 0, 0.28, 0.43, sw, shellEm, SPIRIT_GEM);
      mkMesh(gOcta(0.034, 0), 0xffcc48, 0, 0.39, -0.06, sw, 0xff9220, SPIRIT_GEM);
    },
  },
  // Legacy Steward hammers kept for old save compatibility
  steward_mallet: {
    auraPos: [0, 0.44, 0.04],
    emit: { guard: [0, 0.2, 0], mid: [0, 0.46, 0], tip: [0, 0.56, 0], cast: [0, 0.46, 0.13] },
    build: ({ sw, wc, em }) => {
      const gemCol = wc || 0x62f0a8;
      const gemEm = em || 0x16a868;
      mkMesh(gCyl(0.025, 0.027, 0.58, 6), 0x5f381c, 0, 0.18, 0, sw, 0, CLOTH_OPTS);
      mkMesh(gCyl(0.036, 0.032, 0.05, 6), 0xe6b84c, 0, -0.09, 0, sw, 0x664400, METAL_GOLD);
      mkMesh(gCone(0.034, 0.12, 4), 0xe6b84c, 0, 0.62, 0, sw, 0x664400, METAL_GOLD);
      const headGrp = grp(sw, 0, 0, 0);
      headGrp.rotation.y = Math.PI / 2;
      const head = mkMesh(gCyl(0.095, 0.095, 0.27, 8), 0xd4a042, 0, 0.46, 0, headGrp, 0x4a2f08, METAL_GOLD);
      head.rotation.z = Math.PI / 2;
      for (const s of [-1, 1]) {
        const cap = mkMesh(gCyl(0.105, 0.088, 0.052, 8), 0x5c6674, s * 0.135, 0.46, 0, headGrp, 0x1e2630, METAL_STEEL);
        cap.rotation.z = -s * Math.PI * 0.5;
        mkMesh(gTorus(0.098, 0.01, 4, 10), gemCol, s * 0.09, 0.46, 0, headGrp, gemEm, SPIRIT_GEM).rotation.y = Math.PI / 2;
      }
      mkMesh(gOcta(0.048, 0), gemCol, 0, 0.46, 0.092, headGrp, gemEm, SPIRIT_GEM);
    },
  },
  hammer_earth_anvil: {
    auraPos: [0, 0.48, 0.04],
    emit: { guard: [0, 0.2, 0], mid: [0, 0.49, 0], tip: [0, 0.59, 0], cast: [0, 0.49, 0.16] },
    build: ({ sw, wc, em }) => {
      const earthCol = wc || 0xffb83c;
      const earthEm = em || 0xff8c1a;
      mkMesh(gCyl(0.026, 0.028, 0.64, 6), 0x422a1a, 0, 0.2, 0, sw, 0, DARK_IRON);
      mkMesh(gCyl(0.038, 0.034, 0.055, 6), 0xe6a83c, 0, -0.09, 0, sw, 0x664400, METAL_GOLD);
      mkMesh(gCone(0.04, 0.13, 4), earthCol, 0, 0.66, 0, sw, earthEm, SPIRIT_GEM);
      const headGrp = grp(sw, 0, 0, 0);
      headGrp.rotation.y = Math.PI / 2;
      const body = mkMesh(gCyl(0.114, 0.114, 0.34, 8), 0x4d545e, 0, 0.49, 0, headGrp, 0x1c222a, METAL_STEEL);
      body.rotation.z = Math.PI / 2;
      for (const s of [-1, 1]) {
        const band = mkMesh(gCyl(0.128, 0.105, 0.058, 8), 0xe6ab40, s * 0.165, 0.49, 0, headGrp, 0x5c3c0a, METAL_GOLD);
        band.rotation.z = -s * Math.PI * 0.5;
        mkMesh(gTorus(0.116, 0.011, 4, 10), earthCol, s * 0.1, 0.49, 0, headGrp, earthEm, SPIRIT_GEM).rotation.y = Math.PI / 2;
      }
      mkMesh(gOcta(0.056, 0), earthCol, 0, 0.49, 0.102, headGrp, earthEm, SPIRIT_GEM);
    },
  },
  hammer_jade_chisel: {
    auraPos: [0, 0.48, 0.04],
    emit: { guard: [0, 0.2, 0], mid: [0, 0.49, 0], tip: [0, 0.59, 0], cast: [0, 0.49, 0.15] },
    build: ({ sw, wc, em }) => {
      const jadeCol = wc || 0x7bffcc;
      const jadeEm = em || 0x26e89a;
      mkMesh(gCyl(0.024, 0.026, 0.62, 6), 0x2d4a3a, 0, 0.19, 0, sw, 0, CLOTH_OPTS);
      mkMesh(gCyl(0.038, 0.028, 0.065, 6), 0xffcf54, 0, 0.36, 0, sw, 0x664400, METAL_GOLD);
      mkMesh(gCone(0.036, 0.13, 4), jadeCol, 0, 0.65, 0, sw, jadeEm, SPIRIT_GEM);
      const headGrp = grp(sw, 0, 0, 0);
      headGrp.rotation.y = Math.PI / 2;
      const head = mkMesh(gCyl(0.102, 0.102, 0.31, 8), 0x2eb87c, 0, 0.49, 0, headGrp, 0x146e48, METAL_STEEL);
      head.rotation.z = Math.PI / 2;
      for (const s of [-1, 1]) {
        const cap = mkMesh(gCyl(0.114, 0.092, 0.054, 8), 0xffd258, s * 0.155, 0.49, 0, headGrp, 0x77520a, METAL_GOLD);
        cap.rotation.z = -s * Math.PI * 0.5;
        mkMesh(gTorus(0.104, 0.01, 4, 10), jadeCol, s * 0.095, 0.49, 0, headGrp, jadeEm, SPIRIT_GEM).rotation.y = Math.PI / 2;
      }
      mkMesh(gOcta(0.054, 0), jadeCol, 0, 0.49, 0.102, headGrp, jadeEm, SPIRIT_GEM);
    },
  },
  // --- Lineages 6..11 Signature Tintable Weapon Builders ---
  greatsword_colossus: {
    auraPos: [0, 0.9, 0],
    emit: { guard: [0, 0.1, 0.03], mid: [0, 0.56, 0], tip: [0, 1.15, 0], cast: [0, 0.9, 0] },
    build: ({ sw, wc, em }) => {
      // Heavy Beveled Colossus War Cleaver with bronze ridge, glowing core & steel bevel edge
      mkMesh(gCyl(0.027, 0.029, 0.24, 6), 0x3c2214, 0, -0.04, 0, sw, 0, CLOTH_OPTS);
      mkMesh(gOcta(0.044, 0), 0xd4a448, 0, -0.175, 0, sw, 0x553800, METAL_GOLD);
      mkMesh(gTaperedBox(0.32, 0.072, 0.24, 0.058, 0.058), 0x565e6a, 0, 0.09, 0, sw, 0x1e242c, METAL_STEEL);
      for (const s of [-1, 1]) {
        mkMesh(gCone(0.028, 0.09, 4), 0xd4a448, s * 0.175, 0.125, 0, sw, 0x553800, METAL_GOLD).rotation.z = -s * 0.65;
      }
      mkMesh(gOcta(0.048, 0), wc, 0, 0.095, 0.042, sw, em, SPIRIT_GEM);
      mkMesh(gTaperedBox(0.118, 0.032, 0.15, 0.04, 0.86), 0x2c323c, 0, 0.53, 0, sw, 0x12161c, DARK_IRON);
      mkMesh(gTaperedBox(0.132, 0.014, 0.165, 0.018, 0.82), 0xc4ccd8, 0, 0.52, 0, sw, 0x242a34, METAL_STEEL);
      mkMesh(gTaperedBox(0.034, 0.038, 0.046, 0.044, 0.76), wc, 0, 0.5, 0, sw, em, SPIRIT_GEM);
      mkMesh(gCone(0.092, 0.19, 4), 0xd0d8e4, 0, 1.05, 0, sw, 0x2e3640, METAL_STEEL);
    },
  },
  greatsword_abyss: {
    auraPos: [0, 0.96, 0],
    emit: { guard: [0, 0.11, 0.03], mid: [0, 0.58, 0], tip: [0, 1.2, 0], cast: [0, 0.96, 0] },
    build: ({ sw, wc, em }) => {
      // Abyssal Sovereign Greatsword with horned gold guard, obsidian blade, spirit spine & floating halo
      mkMesh(gCyl(0.027, 0.029, 0.24, 6), 0x241620, 0, -0.05, 0, sw, 0, CLOTH_OPTS);
      mkMesh(gOcta(0.046, 0), wc, 0, -0.18, 0, sw, em, SPIRIT_GEM);
      mkMesh(gTaperedBox(0.35, 0.066, 0.25, 0.056, 0.058), 0x282432, 0, 0.09, 0, sw, 0x141020, DARK_IRON);
      for (const s of [-1, 1]) {
        const horn = mkMesh(gCone(0.036, 0.15, 4), 0xffd24c, s * 0.185, 0.175, 0, sw, 0x664400, METAL_GOLD);
        horn.rotation.z = -s * 0.48;
      }
      mkMesh(gOcta(0.054, 0), wc, 0, 0.1, 0.048, sw, em, SPIRIT_GEM);
      mkMesh(gTaperedBox(0.118, 0.028, 0.158, 0.036, 0.9), 0x1c202a, 0, 0.56, 0, sw, em, DARK_IRON);
      mkMesh(gTaperedBox(0.042, 0.036, 0.062, 0.044, 0.82), wc, 0, 0.53, 0, sw, em, SPIRIT_GEM);
      mkMesh(gCone(0.096, 0.22, 4), wc, 0, 1.1, 0, sw, em, SPIRIT_GEM);
      const halo = mkMesh(gTorus(0.14, 0.012, 4, 14), wc, 0, 0.24, 0, sw, em, {
        tex: 'none',
        transparent: true,
        opacity: 0.78,
        unique: true,
      });
      halo.rotation.x = Math.PI * 0.35;
    },
  },
  spear_azure: {
    auraPos: [0, 0.92, 0],
    emit: { guard: [0, 0.68, 0], mid: [0, 0.9, 0], tip: [0, 1.24, 0], cast: [0, 0.98, 0] },
    build: ({ sw, wc, em }) => {
      // Azure Dragon Twin-Wing Spirit Spear with luminous crystal blade & silk tassel
      mkMesh(gCyl(0.02, 0.024, 1.04, 6), 0x3b2416, 0, 0.38, 0, sw, 0, CLOTH_OPTS);
      mkMesh(gCyl(0.033, 0.026, 0.075, 6), 0xffd23a, 0, -0.14, 0, sw, 0x664400, METAL_GOLD);
      mkMesh(gCyl(0.042, 0.03, 0.115, 8), 0xffd23a, 0, 0.86, 0, sw, 0x664400, METAL_GOLD);
      for (const s of [-1, 1]) {
        const wing = mkMesh(gCone(0.028, 0.14, 4), 0xffd23a, s * 0.07, 0.88, 0, sw, 0x664400, METAL_GOLD);
        wing.rotation.z = -s * 0.72;
      }
      mkMesh(gCone(0.06, 0.35, 4), wc, 0, 1.07, 0, sw, em, SPIRIT_GEM);
      mkMesh(gOcta(0.044, 0), wc, 0, 0.88, 0.04, sw, em, SPIRIT_GEM);
      mkMesh(gTorus(0.075, 0.008, 4, 12), wc, 0, 0.87, 0, sw, em, SPIRIT_GEM).rotation.x = Math.PI * 0.25;
      const tassel = mkMesh(gCone(0.038, 0.2, 6), wc, -0.045, 0.73, 0.02, sw, em, CLOTH_OPTS);
      tassel.rotation.z = -0.15;
    },
  },
  cannon_repeater: {
    auraPos: [0, 0.28, 0.48],
    emit: { guard: [0, 0.24, 0.12], mid: [0, 0.27, 0.34], tip: [0, 0.27, 0.6], cast: [0, 0.27, 0.6], alt: [0.048, 0.27, 0.56], altL: [-0.048, 0.27, 0.56] },
    build: ({ sw, wc, em }) => {
      // Twin-Rail Spirit Repeater Cannon with gold drum magazine & glowing energy rails
      mkMesh(gCyl(0.023, 0.025, 0.2, 6), 0x3b2618, 0, 0.05, 0, sw, 0, CLOTH_OPTS);
      mkMesh(gBox(0.118, 0.105, 0.36), 0x242c38, 0, 0.26, 0.08, sw, 0x10141c, DARK_IRON);
      const drum = mkMesh(gCyl(0.072, 0.072, 0.1, 8), 0xe6b438, 0, 0.355, 0.06, sw, 0x664400, METAL_GOLD);
      drum.rotation.z = Math.PI / 2;
      for (const bx of [-0.038, 0.038]) {
        const barrel = mkMesh(gCyl(0.023, 0.026, 0.46, 6), 0x4b5563, bx, 0.27, 0.36, sw, 0x181e28, METAL_STEEL);
        barrel.rotation.x = Math.PI / 2;
        const rail = mkMesh(gCyl(0.012, 0.012, 0.42, 6), wc, bx, 0.298, 0.36, sw, em, SPIRIT_GEM);
        rail.rotation.x = Math.PI / 2;
      }
      const ring = mkMesh(gCyl(0.078, 0.078, 0.038, 8), 0xffcf48, 0, 0.27, 0.5, sw, 0x664400, METAL_GOLD);
      ring.rotation.x = Math.PI / 2;
      mkMesh(gOcta(0.05, 0), wc, 0, 0.27, 0.575, sw, em, SPIRIT_GEM);
    },
  },
  whisk_daoist: {
    auraPos: [0, 0.62, 0.03],
    emit: { guard: [0, 0.24, 0], mid: [0, 0.52, 0], tip: [0, 0.78, 0], cast: [0, 0.68, 0.04] },
    build: ({ sw, wc, em }) => {
      // Celestial Daoist Horsetail Whisk with gilded lotus calyx, jade beads, flowing silk strands & Taiji spirit ring
      mkMesh(gCyl(0.022, 0.026, 0.44, 6), 0x4e2e1a, 0, 0.12, 0, sw, 0, CLOTH_OPTS);
      mkMesh(gOcta(0.032, 0), 0xffd23a, 0, -0.1, 0, sw, 0x664400, METAL_GOLD);
      mkMesh(gTaperedBox(0.022, 0.022, 0.038, 0.03, 0.14), 0xd4385c, 0, -0.17, 0, sw, 0x521024, CLOTH_OPTS);
      mkMesh(gCyl(0.048, 0.026, 0.08, 8), 0xffd23a, 0, 0.36, 0, sw, 0x664400, METAL_GOLD);
      mkMesh(gTorus(0.052, 0.008, 4, 10), wc, 0, 0.38, 0, sw, em, SPIRIT_GEM).rotation.x = Math.PI / 2;
      mkMesh(gCone(0.096, 0.36, 10), 0xf6f2ff, 0, 0.54, 0, sw, em, CLOTH_OPTS).rotation.x = Math.PI;
      mkMesh(gCone(0.074, 0.36, 8), wc, 0, 0.64, 0, sw, em, { tex: 'none', transparent: true, opacity: 0.74, unique: true });
      mkMesh(gTorus(0.126, 0.012, 4, 14), wc, 0, 0.44, 0, sw, em, SPIRIT_GEM).rotation.x = Math.PI * 0.42;
      mkMesh(gTorus(0.105, 0.008, 4, 12), 0xffd23a, 0, 0.52, 0, sw, 0x664400, METAL_GOLD).rotation.y = Math.PI * 0.3;
      mkMesh(gOcta(0.052, 0), wc, 0, 0.775, 0.02, sw, em, SPIRIT_GEM);
    },
  },
  claw_tiger: {
    auraPos: [0, -0.06, 0.06],
    emit: { guard: [0, 0.1, 0.02], mid: [0, -0.02, 0.04], tip: [0, -0.14, 0.08], cast: [0, -0.12, 0.08] },
    build: ({ sw, wc, em }) => {
      // White-Tiger Qi Gauntlet Claws with layered forearm armor, tiger-eye core & blazing triple qi blades
      mkMesh(gCyl(0.156, 0.142, 0.3, 8), 0x262230, 0, 0.18, 0, sw, 0x100e14, DARK_IRON);
      mkMesh(gCyl(0.168, 0.152, 0.088, 8), 0xf0c248, 0, 0.285, 0, sw, 0x664400, METAL_GOLD);
      mkMesh(gTaperedBox(0.228, 0.206, 0.186, 0.164, 0.168), 0x3b3544, 0, 0.05, 0.02, sw, 0x181420, METAL_STEEL);
      mkMesh(gTorus(0.068, 0.01, 4, 10), 0xffd24c, 0, 0.06, 0.122, sw, 0x664400, METAL_GOLD);
      mkMesh(gOcta(0.058, 0), wc, 0, 0.06, 0.136, sw, em, SPIRIT_GEM);
      for (const s of [-1, 1]) {
        const fin = mkMesh(gCone(0.024, 0.11, 4), 0xf0c248, s * 0.132, 0.19, 0.02, sw, 0x664400, METAL_GOLD);
        fin.rotation.z = -s * 0.42;
      }
      for (const cx of [-0.074, 0, 0.074]) {
        const base = mkMesh(gCyl(0.024, 0.028, 0.048, 6), 0xf0c248, cx, -0.02, 0.04, sw, 0x664400, METAL_GOLD);
        base.rotation.x = -0.16;
        const inner = mkMesh(gCone(0.018, 0.21, 4), 0xe6f2ff, cx, -0.098, 0.05, sw, 0x304058, METAL_STEEL);
        inner.rotation.x = Math.PI - 0.16;
        const claw = mkMesh(gCone(0.028, 0.245, 4), wc, cx, -0.112, 0.058, sw, em, { tex: 'none', transparent: true, opacity: 0.85, unique: true });
        claw.rotation.x = Math.PI - 0.16;
      }
    },
  },
  dagger_shadow: {
    auraPos: [0, 0.6, 0],
    emit: { guard: [0, 0.08, 0], mid: [0, 0.36, 0], tip: [0, 0.72, 0], cast: [0, 0.6, 0] },
    build: ({ sw, wc, em }) => {
      // Abyssal Shadow Kris / Assassin Dagger with spiked guard, serpent wave blade & eclipse ring pommel
      mkMesh(gCyl(0.023, 0.025, 0.19, 6), 0x1a1422, 0, -0.02, 0, sw, 0, CLOTH_OPTS);
      mkMesh(gTorus(0.048, 0.012, 4, 12), wc, 0, -0.135, 0, sw, em, SPIRIT_GEM);
      mkMesh(gOcta(0.024, 0), 0xffcf48, 0, -0.135, 0, sw, 0x664400, METAL_GOLD);
      mkMesh(gTaperedBox(0.21, 0.052, 0.16, 0.044, 0.046), 0x2e263c, 0, 0.08, 0, sw, 0x140e20, DARK_IRON);
      for (const s of [-1, 1]) {
        mkMesh(gCone(0.02, 0.085, 4), 0xd4a848, s * 0.115, 0.1, 0, sw, 0x553800, METAL_GOLD).rotation.z = -s * 0.82;
      }
      mkMesh(gOcta(0.042, 0), wc, 0, 0.09, 0.034, sw, em, SPIRIT_GEM);
      const b1 = mkMesh(gTaperedBox(0.054, 0.018, 0.076, 0.024, 0.25), 0x1e222c, 0.008, 0.23, 0, sw, em, METAL_STEEL);
      b1.rotation.z = -0.05;
      const b2 = mkMesh(gTaperedBox(0.046, 0.016, 0.06, 0.02, 0.25), 0x262a38, -0.006, 0.45, 0, sw, em, METAL_STEEL);
      b2.rotation.z = 0.07;
      const edge1 = mkMesh(gTaperedBox(0.018, 0.012, 0.026, 0.014, 0.25), wc, -0.022, 0.23, 0, sw, em, SPIRIT_GEM);
      edge1.rotation.z = -0.05;
      const edge2 = mkMesh(gTaperedBox(0.016, 0.012, 0.022, 0.014, 0.25), wc, 0.02, 0.45, 0, sw, em, SPIRIT_GEM);
      edge2.rotation.z = 0.07;
      mkMesh(gCone(0.048, 0.2, 4), wc, 0.012, 0.65, 0, sw, em, SPIRIT_GEM).rotation.z = -0.06;
    },
  },
};

export function getWeaponEmitPoints(style?: string, ln = -1): WeaponEmitPoints {
  const key = style && WEAPON_BUILDERS[style] ? style : DEFAULT_STYLE_BY_LN[ln] || 'sword_novice';
  return (WEAPON_BUILDERS[key] || WEAPON_BUILDERS.sword_novice).emit;
}

function buildLineageWeapon(h: AvatarRig, sw: THREE.Group, wc: number, isLeft = false): string {
  const ln = h.master ? 0 : (h.ln ?? -1);
  const plus = h.plus || 0;
  const activeWc = !h.master && h.wFxColor != null ? h.wFxColor : wc;
  const em =
    !h.master && h.wFxColor != null
      ? dimColor(h.wFxColor)
      : ln >= 0
      ? dimColor(LN[ln]?.c ?? wc)
      : dimColor(wc);
  const styleKey =
    !h.master && h.wStyle && WEAPON_BUILDERS[h.wStyle]
      ? h.wStyle
      : DEFAULT_STYLE_BY_LN[ln] || 'sword_novice';
  const entry = WEAPON_BUILDERS[styleKey] || WEAPON_BUILDERS.sword_novice;
  entry.build({ sw, wc: activeWc, em, ln, isLeft });

  if (plus > 0) {
    const auraCol = !h.master && h.wFxColor != null ? h.wFxColor : ln >= 0 ? (LN[ln]?.c ?? wc) : wc;
    const [ax, ay, az] = entry.auraPos;
    const o = mkMesh(
      gIco(0.088 + 0.022 * plus, 0),
      auraCol,
      ax,
      ay,
      az,
      sw,
      auraCol,
      { transparent: true, opacity: 0.45, depthWrite: false, tex: 'none', unique: true }
    );
    o.castShadow = false;
  }
  return styleKey;
}

export function buildWeaponPreviewGroup(opts: {
  style?: string;
  ln?: number;
  plus?: number;
  fxColor?: number;
}): THREE.Group {
  const sw = new THREE.Group();
  const ln = opts.ln ?? -1;
  const plus = opts.plus ?? 0;
  const wc = opts.fxColor ?? (ln >= 0 ? LN[ln]?.c : undefined) ?? TC[Math.min(4, plus + 1)] ?? TC[1];
  const em = dimColor(wc);
  const styleKey =
    opts.style && WEAPON_BUILDERS[opts.style]
      ? opts.style
      : DEFAULT_STYLE_BY_LN[ln] || 'sword_classic';
  const entry = WEAPON_BUILDERS[styleKey] || WEAPON_BUILDERS.sword_novice;
  entry.build({ sw, wc, em, ln });

  if (plus > 0) {
    const auraCol = opts.fxColor ?? (ln >= 0 ? LN[ln]?.c ?? wc : wc);
    const [ax, ay, az] = entry.auraPos;
    const o = mkMesh(
      gIco(0.075 + 0.018 * plus, 0),
      auraCol,
      ax,
      ay,
      az,
      sw,
      auraCol,
      { transparent: true, opacity: 0.36, depthWrite: false, tex: 'none', unique: true }
    );
    o.castShadow = false;
  }
  return sw;
}

/**
 * Tactician Bagua Spirit-Ballista Turret summoned by Lineage 4 (สายค่ายกล).
 * Local firing muzzle aligns cleanly at `(0, 0.30, 0.56)` before `scale`.
 */
export function createTacticianTurret(scale = 1, accentCol = 0xffcf48): THREE.Group {
  const root = new THREE.Group();
  const accentEm = dimColor(accentCol);

  // Octagonal bronze & dark-iron Bagua array pedestal
  mkMesh(gCyl(0.28, 0.34, 0.09, 8), 0x262e3c, 0, 0.045, 0, root, 0x0c1218, DARK_IRON);
  mkMesh(gTorus(0.305, 0.018, 4, 8), 0xe6b438, 0, 0.085, 0, root, 0x664400, METAL_GOLD).rotation.x = Math.PI / 2;
  mkMesh(gCyl(0.18, 0.24, 0.12, 8), 0xc89836, 0, 0.14, 0, root, 0x553800, METAL_GOLD);
  mkMesh(gTorus(0.22, 0.01, 4, 12), accentCol, 0, 0.16, 0, root, accentEm, SPIRIT_GEM).rotation.x = Math.PI / 2;

  // Armored Bagua turret carriage body & twin gear pods
  mkMesh(gBox(0.22, 0.14, 0.34), 0x222a38, 0, 0.27, 0.04, root, 0x0e1420, DARK_IRON);
  for (const s of [-1, 1]) {
    const pod = mkMesh(gCyl(0.068, 0.068, 0.06, 8), 0xd8a83c, s * 0.14, 0.27, 0.02, root, 0x553800, METAL_GOLD);
    pod.rotation.z = Math.PI / 2;
    // Swept golden spirit-ballista bow arms extending along +-X
    const limb = mkMesh(gTaperedBox(0.03, 0.04, 0.044, 0.048, 0.34), 0xffc948, s * 0.19, 0.3, 0.24, root, 0x664400, METAL_GOLD);
    limb.rotation.z = -s * Math.PI * 0.5;
    limb.rotation.y = -s * 0.34;
    mkMesh(gOcta(0.032, 0), accentCol, s * 0.35, 0.3, 0.16, root, accentEm, SPIRIT_GEM);
  }

  // Twin-rail spirit barrel pointing along +Z to muzzle (0, 0.30, 0.56)
  const rail = mkMesh(gCyl(0.038, 0.048, 0.54, 8), 0x3b4656, 0, 0.3, 0.28, root, 0x101824, METAL_STEEL);
  rail.rotation.x = Math.PI / 2;
  const muzzle = mkMesh(gCyl(0.056, 0.044, 0.08, 8), 0xffcf48, 0, 0.3, 0.52, root, 0x664400, METAL_GOLD);
  muzzle.rotation.x = Math.PI / 2;
  mkMesh(gOcta(0.044, 0), accentCol, 0, 0.3, 0.56, root, accentEm, SPIRIT_GEM);

  // Side rune stabilizer fins
  for (const s of [-1, 1]) {
    mkMesh(gTaperedBox(0.024, 0.06, 0.036, 0.09, 0.16), accentCol, s * 0.135, 0.27, 0.04, root, accentEm, SPIRIT_GEM);
  }

  // Dorsal Bagua crystal core & hovering compass ring
  const core = mkMesh(gOcta(0.068, 0), accentCol, 0, 0.41, 0.02, root, accentEm, SPIRIT_GEM);
  core.name = 'turCore';
  const halo = mkMesh(gTorus(0.125, 0.011, 4, 12), accentCol, 0, 0.41, 0.02, root, accentEm, SPIRIT_GEM);
  halo.rotation.x = Math.PI * 0.35;
  halo.name = 'turHalo';

  if (scale !== 1) {
    root.scale.setScalar(scale);
  }
  return root;
}

function seededRng(seed: number): () => number {
  let a = ((seed | 0) + 0x9e3779b9) >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = t + Math.imul(t ^ (t >>> 7), 61 | t) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function isElderMasterFemale(seed: number): boolean {
  const r = seededRng(seed)();
  return r >= 0.5;
}

function buildElderStaff(sw: THREE.Group, style: number, woodCol: number, accentCol: number): void {
  // Vertical walking cane aligned with Y so when arm+wrist angle sums to 0, tip touches ground cleanly
  const staffMat = { tex: 'none' as const, roughness: 0.72, metalness: 0.04 };
  // Main slightly crooked wooden shaft from grip (y=0) down to ferrule tip (y=-0.50)
  const lowerShaft = mkMesh(gCyl(0.022, 0.017, 0.44, 6), woodCol, 0, -0.24, 0, sw, 0, staffMat);
  lowerShaft.rotation.z = 0.025;
  // Brass ferrule tip touching the earth
  mkMesh(gCyl(0.018, 0.014, 0.055, 6), 0xc49c48, -0.005, -0.475, 0, sw, 0, METAL_GOLD);
  // Subtle wood knots along shaft
  for (const ky of [-0.14, -0.32]) {
    mkMesh(gCyl(0.026, 0.026, 0.024, 6), 0x4b2c14, 0, ky, 0, sw, 0, staffMat);
  }
  // Upper section above the hand grip
  mkMesh(gCyl(0.024, 0.023, 0.22, 6), woodCol, 0, 0.09, 0, sw, 0, staffMat);

  if (style === 0) {
    // Classic gnarled shepherd's crook cane + hanging mini gourd
    const hook = mkMesh(gTorus(0.068, 0.02, 5, 10, Math.PI * 1.15), woodCol, 0, 0.21, 0.062, sw, 0, staffMat);
    hook.rotation.y = Math.PI / 2;
    hook.rotation.z = -0.1;
    mkMesh(gDodeca(0.026, 0), woodCol, 0, 0.165, 0.125, sw, 0, staffMat);
    mkMesh(gGourd(0.2), 0xc88438, 0, 0.11, 0.068, sw, 0, staffMat);
  } else if (style === 1) {
    // Segmented bamboo hermit staff with red silk ribbon & jade bead
    for (const ny of [-0.04, -0.22, -0.38, 0.14]) {
      mkMesh(gCyl(0.028, 0.028, 0.018, 6), 0x8a6d30, 0, ny, 0, sw, 0, staffMat);
    }
    mkMesh(gCyl(0.032, 0.026, 0.06, 6), 0xd8b460, 0, 0.21, 0, sw, 0, staffMat);
    mkMesh(gOcta(0.034, 0), accentCol, 0, 0.255, 0, sw, 0, { tex: 'none', roughness: 0.3, metalness: 0.12 });
    const ribbon = mkMesh(gTaperedBox(0.018, 0.018, 0.032, 0.026, 0.13), 0xb83030, 0.025, 0.12, 0.015, sw, 0, CLOTH_OPTS);
    ribbon.rotation.z = -0.24;
  } else {
    // Carved elder dragon-knot T-handle walking stick with amber jade cabochon
    const handle = mkMesh(gCyl(0.022, 0.022, 0.17, 6), 0x5c361a, 0, 0.205, 0.02, sw, 0, staffMat);
    handle.rotation.x = Math.PI / 2;
    mkMesh(gDodeca(0.032, 0), 0xc49c48, 0, 0.205, 0.1, sw, 0, METAL_GOLD);
    mkMesh(gDodeca(0.028, 0), 0xc49c48, 0, 0.205, -0.06, sw, 0, METAL_GOLD);
    mkMesh(gOcta(0.03, 0), accentCol, 0, 0.232, 0.02, sw, 0, { tex: 'none', roughness: 0.25, metalness: 0.15 });
  }
}

function dressElderMaster(h: AvatarRig): void {
  const g = h.grp;
  while (g.children.length) g.remove(g.children[0]);

  const rng = seededRng(h.g || 0);
  const f = rng() >= 0.5;

  const palettes = [
    { robe: 0x7c2632, inner: 0xf4ebd6, trim: 0xd6a844, sash: 0x3a2014 }, // Deep plum crimson
    { robe: 0x2c6352, inner: 0xf3efe2, trim: 0xc9a452, sash: 0x2f2518 }, // Sage jade
    { robe: 0x2f4368, inner: 0xeee9dc, trim: 0xd0a84c, sash: 0x231b16 }, // Ink indigo
    { robe: 0x875128, inner: 0xf5ecd8, trim: 0xd9b25c, sash: 0x3b2212 }, // Autumn ochre
    { robe: 0x54386c, inner: 0xf2ecf4, trim: 0xd4ac54, sash: 0x2c1b28 }, // Twilight plum
  ];
  const pal = palettes[(rng() * palettes.length) | 0];
  const hairCols = [0xf2efe8, 0xe2ded6, 0xcfcfc8];
  const hairCol = hairCols[(rng() * hairCols.length) | 0];
  const eSkinIdx = (rng() * SKIN_TONE_PALETTE.length) | 0;
  const skn = SKIN_TONE_PALETTE[eSkinIdx];
  const eNoseCol = SKIN_NOSE_PALETTE[eSkinIdx];
  const eBlushCol = SKIN_BLUSH_PALETTE[eSkinIdx];
  const eHeight = 0.91 + rng() * 0.16;
  const eBuild = 0.92 + rng() * 0.18;
  const headStyle = (rng() * 4) | 0; // 0: Daoist bun, 1: bamboo sage hat, 2: elder cloth cap, 3: twin/low bun
  const beardStyle = (rng() * 3) | 0; // 0: long flowing sage beard, 1: goatee + mustache, 2: full beard
  const staffStyle = (rng() * 3) | 0;
  const staffWoods = [0x6e4320, 0x563418, 0x7a5429];
  const staffWood = staffWoods[(rng() * staffWoods.length) | 0];
  const staffAccents = [0x4cc48a, 0xe6a838, 0x62b8e0];
  const staffAccent = staffAccents[(rng() * staffAccents.length) | 0];

  const bd = grp(g);
  bd.scale.set(eBuild, eHeight, eBuild);
  // Cozy hunched elder upper torso group (slight elderly stoop without breaking hip leg pivots)
  const hunch = grp(bd, 0, 0.44, 0);
  hunch.rotation.x = 0.14;

  // Cozy plump chubby elder robe torso with beveled shoulder yoke connecting cleanly into collar & neck
  mkMesh(gTaperedBox(0.45, 0.33, 0.44, 0.32, 0.23), pal.robe, 0, 0.225, 0, hunch, 0, CLOTH_OPTS);
  mkMesh(gTaperedBox(0.26, 0.19, 0.45, 0.33, 0.044), pal.robe, 0, 0.362, 0, hunch, 0, CLOTH_OPTS);
  mkMesh(gTaperedBox(0.44, 0.32, 0.48, 0.36, 0.14), pal.robe, 0, 0.08, 0, hunch, 0, CLOTH_OPTS);
  mkMesh(gTaperedBox(0.18, 0.22, 0.12, 0.18, 0.20, 0.014, 0), pal.inner, 0, 0.242, 0.062, hunch, 0, CLOTH_OPTS);
  // Seated hexagonal elder collar & folded cloth lapel (clear of chin & shawl top plane)
  const eCol = mkMesh(gCyl(0.114, 0.148, 0.044, 6), pal.inner, 0, 0.406, 0.004, hunch, 0, CLOTH_OPTS);
  eCol.rotation.y = Math.PI / 6;
  eCol.scale.z = 0.82;
  for (const s of [-1, 1]) {
    const lapel = mkMesh(gTaperedBox(0.042, 0.02, 0.028, 0.02, 0.19), pal.trim, s * 0.062, 0.242, 0.178, hunch, 0, METAL_GOLD);
    lapel.rotation.z = s * 0.42;
    lapel.rotation.x = -0.15;
  }
  // Crisp hexagonal shoulder shawl enclosing shoulder yoke cleanly & clear of arm sockets
  const shawl = mkMesh(gCyl(0.175, 0.292, 0.056, 6), pal.inner, 0, 0.386, 0, hunch, 0, CLOTH_OPTS);
  shawl.rotation.y = Math.PI / 6;
  shawl.scale.z = 0.86;
  const shawlTrim = mkMesh(gCyl(0.296, 0.312, 0.018, 6), pal.trim, 0, 0.352, 0, hunch, 0, METAL_GOLD);
  shawlTrim.rotation.y = Math.PI / 6;
  shawlTrim.scale.z = 0.86;

  // Sleek short lower elder tunic hem + belt sash + medicine gourd at waist
  const eSkirt = mkMesh(gCyl(0.225, 0.295, 0.14, 6), pal.robe, 0, 0.415, 0, bd, 0, CLOTH_OPTS);
  eSkirt.rotation.y = Math.PI / 6;
  const eSkirtTrim = mkMesh(gCyl(0.285, 0.3, 0.026, 6), pal.trim, 0, 0.345, 0, bd, 0, METAL_GOLD);
  eSkirtTrim.rotation.y = Math.PI / 6;
  mkMesh(gTaperedBox(0.45, 0.34, 0.49, 0.37, 0.085), pal.sash, 0, 0.47, 0, bd, 0, CLOTH_OPTS);
  mkMesh(gTaperedBox(0.105, 0.032, 0.12, 0.034, 0.07), pal.trim, 0, 0.47, 0.182, bd, 0, METAL_GOLD);
  mkMesh(gGourd(0.26), 0xb87634, -0.2, 0.37, 0.135, bd, 0, CLOTH_OPTS);

  // Chubby sturdy legs in fitted shorts + bare knees + cozy socks & plump elder slippers
  h.body = bd;
  h.leg = [];
  h.arm = [];
  h.forearm = undefined;
  for (const s of [-1, 1]) {
    const l = grp(bd, s * 0.106, 0.365, 0);
    mkMesh(gOcta(0.078, 0), 0x2a2520, 0, 0, 0, l, 0, CLOTH_OPTS);
    mkMesh(gTaperedBox(0.152, 0.152, 0.144, 0.144, 0.088), 0x2a2520, 0, -0.042, 0, l, 0, CLOTH_OPTS);
    mkMesh(gTaperedBox(0.132, 0.132, 0.118, 0.118, 0.106), skn, 0, -0.134, 0, l, 0, SKIN_OPTS);
    mkMesh(gTaperedBox(0.122, 0.122, 0.118, 0.118, 0.098), pal.inner, 0, -0.23, 0, l, 0, CLOTH_OPTS);
    mkMesh(gTaperedBox(0.118, 0.145, 0.142, 0.195, 0.098, 0, 0.02), 0x362418, 0, -0.309, 0.02, l, 0, CLOTH_OPTS);
    h.leg.push(l);

    // Clean single-piece elder sleeve & hand mounted cleanly below shawl hem
    const r = grp(hunch, s * 0.258, 0.312, 0.005);
    mkMesh(gTaperedBox(0.150, 0.150, 0.148, 0.148, 0.048), pal.robe, 0, -0.004, 0, r, 0, CLOTH_OPTS);
    mkMesh(gTaperedBox(0.148, 0.148, 0.224, 0.224, 0.265), pal.robe, 0, -0.155, 0, r, 0, CLOTH_OPTS);
    mkMesh(gTaperedBox(0.218, 0.218, 0.232, 0.232, 0.042), pal.inner, 0, -0.272, 0, r, 0, CLOTH_OPTS);
    mkMesh(gTaperedBox(0.102, 0.09, 0.084, 0.074, 0.094), skn, 0, -0.308, 0, r, 0, SKIN_OPTS);
    h.arm.push(r);
  }

  // Faceted neck seated cleanly between chest/collar and chubby chin of elder head
  const eNeck = mkMesh(gCyl(0.064, 0.082, 0.15, 6), skn, 0, 0.445, 0.012, hunch, 0, SKIN_OPTS);
  eNeck.rotation.y = Math.PI / 6;
  const headY = 0.618;
  const headZ = 0.032;
  mkMesh(gLowPolyHead(0.42, 0.37, 0.40, 0.68), skn, 0, headY, headZ, hunch, 0, SKIN_OPTS);

  const zEye = headZ + 0.168;
  for (const s of [-1, 1]) {
    const ear = mkMesh(gOcta(0.048, 0), skn, s * 0.208, headY - 0.01, headZ - 0.01, hunch, 0, SKIN_OPTS);
    ear.scale.set(0.5, 1.12, 0.56);

    // Bushy silver/white elder eyebrows + gentle smiling squint eyes
    const brow = mkMesh(gTaperedBox(0.086, 0.016, 0.07, 0.016, 0.024), hairCol, s * 0.07, headY + 0.062, zEye + 0.005, hunch, 0, HAIR_OPTS);
    brow.rotation.z = s * 0.14;
    brow.rotation.x = -0.05;

    const eye = mkMesh(gTaperedBox(0.064, 0.012, 0.048, 0.012, 0.022), 0x2b1d12, s * 0.068, headY + 0.012, zEye + 0.002, hunch, 0, HAIR_OPTS);
    eye.rotation.z = s * 0.08;

    const blush = mkMesh(gTaperedBox(0.052, 0.008, 0.04, 0.008, 0.028), eBlushCol, s * 0.092, headY - 0.038, zEye - 0.008, hunch, 0, SKIN_OPTS);
    blush.rotation.x = -0.04;
  }
  const nose = mkMesh(gCone(0.024, 0.044, 3), eNoseCol, 0, headY - 0.016, zEye + 0.008, hunch, 0, SKIN_OPTS);
  nose.rotation.x = Math.PI * 0.35;
  mkMesh(gTaperedBox(0.048, 0.012, 0.036, 0.012, 0.012), 0x9c5242, 0, headY - 0.072, zEye - 0.005, hunch, 0, SKIN_OPTS);

  // Elder male beard variations
  if (!f) {
    for (const s of [-1, 1]) {
      const stache = mkMesh(gCone(0.022, 0.098, 4), hairCol, s * 0.048, headY - 0.055, zEye + 0.008, hunch, 0, HAIR_OPTS);
      stache.rotation.z = -s * 1.24;
      stache.rotation.y = s * 0.22;
    }
    if (beardStyle === 0) {
      const longBeard = mkMesh(gCone(0.058, 0.24, 4), hairCol, 0, headY - 0.19, zEye - 0.005, hunch, 0, HAIR_OPTS);
      longBeard.rotation.x = Math.PI - 0.14;
    } else if (beardStyle === 1) {
      const goatee = mkMesh(gCone(0.038, 0.14, 4), hairCol, 0, headY - 0.145, zEye - 0.004, hunch, 0, HAIR_OPTS);
      goatee.rotation.x = Math.PI - 0.12;
    } else {
      const fullBeard = mkMesh(gTaperedBox(0.115, 0.062, 0.065, 0.042, 0.15), hairCol, 0, headY - 0.14, zEye - 0.01, hunch, 0, HAIR_OPTS);
      fullBeard.rotation.x = -0.14;
    }
  }

  // Silver/white elder chiseled hair cap & side locks sized to plump head
  mkMesh(gLowPolyHead(0.445, 0.23, 0.435, 0.94), hairCol, 0, headY + 0.105, headZ - 0.018, hunch, 0, HAIR_OPTS);
  mkMesh(gTaperedBox(0.39, 0.125, 0.34, 0.085, 0.2), hairCol, 0, headY + 0.01, headZ - 0.15, hunch, 0, HAIR_OPTS).rotation.x = 0.12;
  for (const s of [-1, 1]) {
    const lock = mkMesh(gTaperedBox(0.052, 0.072, 0.026, 0.036, 0.2), hairCol, s * 0.204, headY - 0.03, headZ + 0.04, hunch, 0, HAIR_OPTS);
    lock.rotation.z = s * 0.1;
  }

  // Randomized elder headwear / faceted hair bun style
  if (headStyle === 1) {
    // Broad hexagonal woven bamboo hermit hat
    const eHat = mkMesh(gCone(0.4, 0.195, 6), 0xcda95e, 0, headY + 0.22, headZ - 0.01, hunch, 0, CLOTH_OPTS);
    eHat.rotation.y = Math.PI / 6;
    const eHatTop = mkMesh(gCone(0.15, 0.075, 6), 0xa8823c, 0, headY + 0.29, headZ - 0.01, hunch, 0, CLOTH_OPTS);
    eHatTop.rotation.y = Math.PI / 6;
  } else if (headStyle === 2) {
    // Faceted hexagonal scholar cap with jade gem
    const eCap = mkMesh(gCyl(0.175, 0.232, 0.13, 6), pal.robe, 0, headY + 0.18, headZ - 0.01, hunch, 0, CLOTH_OPTS);
    eCap.rotation.y = Math.PI / 6;
    const eCapBand = mkMesh(gCyl(0.232, 0.238, 0.038, 6), pal.trim, 0, headY + 0.12, headZ - 0.01, hunch, 0, METAL_GOLD);
    eCapBand.rotation.y = Math.PI / 6;
    mkMesh(gOcta(0.032, 0), staffAccent, 0, headY + 0.125, headZ + 0.21, hunch, 0, { tex: 'none', roughness: 0.28 });
  } else if (headStyle === 3 && f) {
    // Faceted grandmother hexagonal hair bun + jade pin
    mkMesh(gCyl(0.068, 0.092, 0.11, 6), hairCol, 0, headY + 0.21, headZ - 0.07, hunch, 0, HAIR_OPTS);
    mkMesh(gCyl(0.012, 0.012, 0.36, 4), pal.trim, 0, headY + 0.22, headZ - 0.07, hunch, 0, METAL_GOLD).rotation.z = 1.25;
    const eHeadband = mkMesh(gCyl(0.216, 0.226, 0.035, 6), pal.robe, 0, headY + 0.145, headZ - 0.01, hunch, 0, CLOTH_OPTS);
    eHeadband.rotation.y = Math.PI / 6;
  } else {
    // Classic elder hexagonal topknot + wooden/jade hairpin
    mkMesh(gCyl(0.064, 0.086, 0.105, 6), hairCol, 0, headY + 0.225, headZ - 0.025, hunch, 0, HAIR_OPTS);
    mkMesh(gCyl(0.076, 0.092, 0.075, 6), pal.trim, 0, headY + 0.21, headZ - 0.025, hunch, 0, METAL_GOLD);
    mkMesh(gCyl(0.011, 0.011, 0.32, 4), 0x6b4322, 0, headY + 0.23, headZ - 0.025, hunch, 0, CLOTH_OPTS).rotation.z = Math.PI / 2;
  }

  // Right hand holds the Elder Walking Staff seated squarely in palm
  const sw = new THREE.Group();
  sw.position.set(0, -0.312, 0.024);
  h.arm[1].add(sw);
  h.sw = sw;
  buildElderStaff(sw, staffStyle, staffWood, staffAccent);

  h.cp = undefined;
  h.ring = null;
  h.bar = undefined;
  h.grp.traverse((o) => {
    if ((o as THREE.Mesh).isMesh) {
      const m = o as THREE.Mesh;
      const mat = m.material as THREE.MeshStandardMaterial | undefined;
      m.receiveShadow = false;
      m.castShadow = Boolean(mat && !mat.transparent && !mat.polygonOffset && !m.userData?.noHit);
    }
  });
  h.blob = createBlobShadow(0.84);
  h.grp.add(h.blob);
}

/**
 * Rich, multi-layered faceted stylized low-poly Xianxia Disciple / Master rig.
 */
export function dressAvatar(h: AvatarRig): void {
  if (h.master) {
    dressElderMaster(h);
    return;
  }
  const g = h.grp;
  while (g.children.length) g.remove(g.children[0]);

  const bd = grp(g);
  const f = h.g;
  const ln = h.ln ?? -1;
  const look = h.look;
  const skinIdx = look ? Math.abs(look.skinIdx | 0) % SKIN_TONE_PALETTE.length : f ? 0 : 1;
  const SKN = SKIN_TONE_PALETTE[skinIdx];
  const noseCol = SKIN_NOSE_PALETTE[skinIdx];
  const blushCol = SKIN_BLUSH_PALETTE[skinIdx];
  const hairColorIdx = look ? Math.abs(look.hairColorIdx | 0) % HAIR_COLOR_PALETTE.length : f ? 2 : 0;
  const hairStyleIdx = look
    ? Math.abs(look.hairStyle | 0) % (f ? FEMALE_HAIR_STYLE_LABELS.length : 8)
    : f
    ? ln === 3
      ? 1
      : 0
    : ln === 0
    ? 1
    : 0;
  const eyeColorIdx = look ? Math.abs(look.eyeColorIdx | 0) % EYE_COLOR_PALETTE.length : f ? 2 : 1;
  const browStyle = look ? Math.abs(look.browStyle | 0) % 4 : 0;
  const faceStyle = look ? Math.abs(look.faceStyle | 0) % 3 : 0;
  const faceMark = look ? Math.abs(look.faceMark | 0) % 3 : 0;
  const heightScale = look && Number.isFinite(look.heightScale) ? look.heightScale : 1;
  const buildScale = look && Number.isFinite(look.buildScale) ? look.buildScale : 1;
  const bustScale = f
    ? Math.max(0.72, Math.min(1.44, look && Number.isFinite(look.bustScale) ? look.bustScale! : 1))
    : 1;
  bd.scale.set(buildScale, heightScale, buildScale);
  const t = tierOf(h);
  const activeCharSkin = ln >= 0 && h.charSkinId ? getCharSkinDef(h.charSkinId) : undefined;
  const theme = getLineageOutfitTheme(ln, h.charSkinId);
  const armVis = h.eqArmor;
  const armRar = armVis ? Math.max(0, Math.min(3, armVis.rarity)) : -1;
  const armPal = armRar >= 0 ? GEAR_VISUAL_PALETTE[armRar] : null;
  // Preserve each path's signature robe palette or equipped Character Skin palette!
  const ac = theme.primary;
  const secCol = theme.secondary;
  const innerCol = theme.inner;
  const wc = TC[h.w] ?? TC[0];
  const hasCustomSkin = !!(activeCharSkin && activeCharSkin.rarity > 0);
  const skinRar = activeCharSkin ? activeCharSkin.rarity : 0;
  const ae = hasCustomSkin || armRar >= 2 ? dimColor(theme.primary) : theme.emissive;
  const trimCol = hasCustomSkin
    ? theme.trim
    : armRar >= 3
    ? 0xffd23a
    : armRar >= 2
    ? theme.trim
    : armPal
    ? armPal.trim
    : t >= 3
    ? 0xffd23a
    : theme.trim;
  const trimEm = hasCustomSkin
    ? dimColor(theme.trim)
    : armRar >= 3
    ? 0x664400
    : armRar >= 2
    ? dimColor(theme.trim)
    : t >= 3
    ? 0x664400
    : 0;
  const armEffectTier = hasCustomSkin ? Math.max(skinRar, armRar >= 0 ? armRar : 0) : armRar >= 0 ? armRar : t;
  const trimOpts = armEffectTier >= 3 ? METAL_GOLD : armEffectTier >= 1 ? METAL_STEEL : { tex: 'none' as const, roughness: 0.4, metalness: 0.3 };
  // สายกายา (ln=1) & สายดาบยักษ์ (ln=6) always start armored; others scale with tier, skin rarity & armor rarity
  const armPlastronLevel =
    ln === 1 || ln === 6
      ? Math.max(2, t, armRar, skinRar)
      : ln === -1
      ? 0
      : Math.max(t, skinRar >= 2 ? skinRar : 0, armRar >= 2 ? armRar : armRar === 1 ? 2 : 0);
  const chestGemCol = hasCustomSkin ? theme.gem : armVis ? resolveGearAccentHex(armVis, theme.gem) : theme.gem;
  const bodyOpts =
    (ln === 1 || ln === 6) && (armRar >= 1 || hasCustomSkin || ln === 6)
      ? METAL_STEEL
      : armRar >= 3 || skinRar >= 3
      ? METAL_STEEL
      : CLOTH_OPTS;

  // Crisp hexagonal neck bridging plump upper chest yoke and chubby head chin seamlessly
  const dNeck = mkMesh(gCyl(0.068, 0.086, 0.17, 6), SKN, 0, 1.0, 0.005, bd, 0, SKIN_OPTS);
  dNeck.rotation.y = Math.PI / 6;

  // Torso: for females (every lineage & novice), contoured hourglass bodice + open collarbone neckline
  const chestScale = ln === 1 || ln === 6 ? 1.08 : ln === 11 ? 0.96 : 1;
  const chestZOff = ln === 1 || ln === 6 ? 0.012 : 0;
  const bustExtraZ = f ? (bustScale - 1) * 0.032 : 0;
  if (f) {
    // Hourglass upper bodice tapering neatly to slim cinched waist
    mkMesh(
      gTaperedBox(0.415 * chestScale, 0.275 * chestScale, 0.315, 0.22, 0.29),
      ac,
      0,
      0.775,
      0,
      bd,
      ae,
      bodyOpts
    );
    // Base sweetheart bodice core
    mkMesh(
      gTaperedBox(0.34 * chestScale, 0.175, 0.302 * chestScale, 0.135, 0.145, 0.016, 0),
      ac,
      0,
      0.804,
      0.036,
      bd,
      ae,
      bodyOpts
    );
    // Randomized twin sculpted 3D bust mounds (`bustScale` small ~0.72 to large ~1.44)
    const cupR = (0.046 + bustScale * 0.025) * chestScale;
    const cupDepth = 0.036 + bustScale * 0.068;
    const cupX = (0.068 + (bustScale - 1) * 0.008) * chestScale;
    const cupY = 0.808 - Math.max(0, bustScale - 1) * 0.014;
    const cupZ = 0.088 + bustScale * 0.036;
    for (const s of [-1, 1]) {
      const bust = mkMesh(
        gCyl(cupR * 0.56, cupR, cupDepth, 6),
        ac,
        s * cupX,
        cupY,
        cupZ,
        bd,
        ae,
        bodyOpts
      );
      bust.rotation.x = Math.PI / 2 + 0.12;
      bust.rotation.z = -s * 0.12;
      bust.scale.set(1.06, 1, 0.92);
      // Soft skin upper curve peeking naturally at sweetheart neckline
      const skinCup = mkMesh(
        gCyl(cupR * 0.42, cupR * 0.72, cupDepth * 0.58, 6),
        SKN,
        s * (cupX * 0.88),
        cupY + 0.026,
        cupZ - 0.016,
        bd,
        0,
        SKIN_OPTS
      );
      skinCup.rotation.x = Math.PI / 2 + 0.14;
      skinCup.scale.set(0.95, 1, 0.78);
    }
    // Sloped upper shoulder strap yoke bridging chest into choker/neck
    mkMesh(
      gTaperedBox(0.23, 0.165, 0.395 * chestScale, 0.265 * chestScale, 0.036),
      ac,
      0,
      0.926,
      0,
      bd,
      ae,
      bodyOpts
    );
    // Slim hip curve (0.4675 .. 0.6425) cleanly housing shorts & thighs
    mkMesh(
      gTaperedBox(0.315, 0.22, 0.392, 0.262, 0.175),
      ln === 1 ? secCol : ac,
      0,
      0.555,
      0,
      bd,
      ae,
      bodyOpts
    );
    // Open bare collarbone / sweetheart décolleté panel blending seamlessly into neck
    mkMesh(
      gTaperedBox(0.195, 0.145, 0.112, 0.128, 0.135, 0.014, 0),
      SKN,
      0,
      0.878,
      0.064,
      bd,
      0,
      SKIN_OPTS
    );
    // Chic low-cut choker neckband instead of high covered turtleneck
    const choker = mkMesh(
      gCyl(0.088, 0.098, 0.026, 6),
      ln === 2 || ln === 3 ? secCol : trimCol,
      0,
      0.954,
      0.005,
      bd,
      ln === 2 || ln === 3 ? 0 : trimEm,
      ln === 2 || ln === 3 ? CLOTH_OPTS : trimOpts
    );
    choker.rotation.y = Math.PI / 6;
  } else {
    // Athletic V-tapered male torso harmonizing cleanly with female proportions
    mkMesh(
      gTaperedBox(0.455 * chestScale, 0.295 * chestScale, 0.335, 0.235, 0.29),
      ac,
      0,
      0.775,
      0,
      bd,
      ae,
      bodyOpts
    );
    // Sloped faceted upper shoulder yoke so torso connects cleanly into stand collar & neck
    mkMesh(
      gTaperedBox(0.255, 0.18, 0.435 * chestScale, 0.285 * chestScale, 0.036),
      ac,
      0,
      0.926,
      0,
      bd,
      ae,
      bodyOpts
    );
    // Trim athletic pelvis / hip frustum spanning down to 0.4675 so thighs socket cleanly with zero gap
    mkMesh(
      gTaperedBox(0.335, 0.235, 0.388, 0.268, 0.175),
      ln === 1 ? secCol : ac,
      0,
      0.555,
      0,
      bd,
      ae,
      bodyOpts
    );

    mkMesh(
      gTaperedBox(0.205, 0.23, 0.125, 0.185, 0.265, 0.01, 0),
      innerCol,
      0,
      0.798,
      0.044,
      bd,
      0,
      CLOTH_OPTS
    );

    // Sleek faceted hexagonal stand collar seated directly onto upper shoulder yoke (0.925 .. 0.975)
    const standCol = mkMesh(
      gCyl(0.112, 0.146, ln === 2 ? 0.056 : 0.046, 6),
      ln === 2 ? secCol : innerCol,
      0,
      ln === 2 ? 0.952 : 0.948,
      0.004,
      bd,
      0,
      CLOTH_OPTS
    );
    standCol.rotation.y = Math.PI / 6;
  }

  // Crisp faceted crossed Xianxia V-lapel collar flush along chest front (adapts smoothly to bustScale)
  const lapelCol = ln === 3 ? secCol : trimCol;
  const lapelOpts = ln === 3 ? CLOTH_OPTS : trimOpts;
  for (const s of [-1, 1]) {
    const lapel = mkMesh(
      gTaperedBox(f ? 0.028 : ln === 4 ? 0.04 : 0.032, 0.016, 0.022, 0.016, f ? 0.195 : 0.225),
      lapelCol,
      s * (f ? 0.066 : 0.064),
      f ? 0.795 : 0.805,
      (f ? 0.148 + bustExtraZ * 0.75 : 0.148) + chestZOff,
      bd,
      ln === 3 ? 0 : trimEm,
      lapelOpts
    );
    lapel.rotation.z = s * (f ? 0.48 : 0.44);
    lapel.rotation.x = -0.14;
  }

  // Chest Spirit Medallion / Armored Plastron + lineage-styled chest ornament
  const chestFrontZ = (f ? 0.156 + bustExtraZ : 0.156) + chestZOff;
  if (ln === 3) {
    mkMesh(gTorus(0.052, 0.01, 4, 8), trimCol, 0, 0.805, f ? 0.156 + bustExtraZ : 0.156, bd, trimEm, METAL_GOLD);
    mkMesh(gOcta(0.034, 0), chestGemCol, 0, 0.805, f ? 0.164 + bustExtraZ : 0.164, bd, dimColor(chestGemCol), { tex: 'none', roughness: 0.18 });
  } else if (ln === 8) {
    // Gunner: diagonal leather & brass ammo bandolier across chest
    const band = mkMesh(gTaperedBox(0.042, 0.02, 0.042, 0.02, f ? 0.36 : 0.39), theme.sash, 0, 0.78, chestFrontZ, bd, 0, CLOTH_OPTS);
    band.rotation.z = -0.68;
    for (let k = -1; k <= 1; k++) {
      const shell = mkMesh(gCyl(0.015, 0.015, 0.046, 6), trimCol, k * 0.066, 0.78 + k * 0.052, chestFrontZ + 0.015, bd, trimEm, METAL_GOLD);
      shell.rotation.z = -0.68;
    }
  } else if (ln === 9) {
    // Daoist: sacred Yin-Yang chest emblem medallion
    mkMesh(gTorus(0.054, 0.011, 4, 8), trimCol, 0, 0.8, f ? 0.158 + bustExtraZ : 0.158, bd, trimEm, METAL_GOLD);
    mkMesh(gCyl(0.04, 0.04, 0.014, 8), theme.inner, 0, 0.812, f ? 0.162 + bustExtraZ : 0.162, bd, 0, CLOTH_OPTS).rotation.x = Math.PI / 2;
    mkMesh(gCyl(0.04, 0.04, 0.014, 8), secCol, 0, 0.788, f ? 0.16 + bustExtraZ : 0.16, bd, 0, CLOTH_OPTS).rotation.x = Math.PI / 2;
  } else if (ln === 10) {
    // Brawler: crossed martial arts chest wraps + glowing qi core knot
    for (const s of [-1, 1]) {
      const strap = mkMesh(gTaperedBox(0.03, 0.016, 0.03, 0.016, f ? 0.3 : 0.32), trimCol, 0, 0.785, f ? 0.156 + bustExtraZ : 0.156, bd, trimEm, CLOTH_OPTS);
      strap.rotation.z = s * 0.72;
    }
    mkMesh(gOcta(0.034, 0), chestGemCol, 0, 0.79, f ? 0.168 + bustExtraZ : 0.17, bd, dimColor(chestGemCol), { tex: 'none', roughness: 0.16 });
  } else if (ln === 11) {
    // Shadow: sleek double stealth cross-straps + crescent shadow clasp
    for (const s of [-1, 1]) {
      const strap = mkMesh(gTaperedBox(0.024, 0.014, 0.024, 0.014, f ? 0.3 : 0.32), secCol, 0, 0.79, f ? 0.154 + bustExtraZ : 0.154, bd, 0, CLOTH_OPTS);
      strap.rotation.z = s * 0.78;
    }
    mkMesh(gTorus(0.034, 0.008, 4, 8), trimCol, 0, 0.8, f ? 0.164 + bustExtraZ : 0.166, bd, trimEm, METAL_STEEL);
    mkMesh(gOcta(0.024, 0), chestGemCol, 0, 0.8, f ? 0.17 + bustExtraZ : 0.172, bd, dimColor(chestGemCol), { tex: 'none', roughness: 0.16 });
  } else if (armPlastronLevel >= 2 && (ln === 1 || ln === 6 || armRar >= 2 || skinRar >= 2 || t >= 2)) {
    const pl = mkMesh(
      gTaperedBox(f ? 0.29 : 0.33, 0.026, f ? 0.19 : 0.22, 0.022, f ? 0.15 : 0.16),
      ln === 1 || ln === 6 ? secCol : trimCol,
      0,
      0.805,
      chestFrontZ,
      bd,
      ln === 1 || ln === 6 ? 0 : trimEm,
      trimOpts
    );
    pl.rotation.x = -0.14;
    mkMesh(gOcta(0.04, 0), chestGemCol, 0, 0.81, chestFrontZ + 0.02, bd, dimColor(chestGemCol), { tex: 'none', roughness: 0.2 });
    if (armPlastronLevel >= 3 || ln === 2 || ln === 6 || ln === 7) {
      for (const s of [-1, 1]) {
        const fin = mkMesh(
          gTaperedBox(0.072, 0.024, 0.048, 0.02, 0.032),
          ln === 2 ? secCol : trimCol,
          s * 0.132,
          f ? 0.882 : 0.89,
          (f ? 0.125 : 0.138) + chestZOff,
          bd,
          ln === 2 ? 0x181040 : trimEm,
          trimOpts
        );
        fin.rotation.z = -s * 0.32;
      }
    }
  } else if (armVis && ln >= 0) {
    mkMesh(gTaperedBox(0.072, 0.016, 0.054, 0.014, 0.056), trimCol, 0, 0.8, f ? 0.152 + bustExtraZ : 0.152, bd, trimEm, trimOpts);
    mkMesh(gOcta(0.032, 0), chestGemCol, 0, 0.8, f ? 0.162 + bustExtraZ : 0.162, bd, dimColor(chestGemCol), { tex: 'none', roughness: 0.22 });
  } else if (skinRar >= 1 && ln >= 0) {
    mkMesh(gTaperedBox(0.07, 0.016, 0.052, 0.014, 0.054), trimCol, 0, 0.802, f ? 0.15 + bustExtraZ : 0.15, bd, trimEm, trimOpts);
    mkMesh(gOcta(0.03, 0), chestGemCol, 0, 0.802, f ? 0.16 + bustExtraZ : 0.16, bd, dimColor(chestGemCol), { tex: 'none', roughness: 0.18 });
  }

  // Female lower wear (all lineages & novice): sleek non-flared micro-skort over fitted short hot-pants
  if (f) {
    const hotPantsCol = ln === -1 ? secCol : ln === 3 ? innerCol : 0x1a1624;
    // Fitted non-flared micro-skirt wrap hugging hips straight down (y = 0.405 .. 0.521)
    const fSkirt = mkMesh(gCyl(0.194, 0.192, 0.116, 6), ac, 0, 0.463, 0, bd, ae, CLOTH_OPTS);
    fSkirt.rotation.y = Math.PI / 6;
    fSkirt.scale.set(1.03, 1, 0.72);
    // Inner fitted hot-pants layer visible neatly underneath
    const fSkirtIn = mkMesh(gCyl(0.184, 0.178, 0.106, 6), hotPantsCol, 0, 0.436, 0.008, bd, 0, CLOTH_OPTS);
    fSkirtIn.rotation.y = Math.PI / 6;
    fSkirtIn.scale.set(1.0, 1, 0.7);
    // Slim straight trim border (no outward flare)
    const fSkirtTrim = mkMesh(gCyl(0.193, 0.193, 0.016, 6), trimCol, 0, 0.41, 0, bd, trimEm, trimOpts);
    fSkirtTrim.rotation.y = Math.PI / 6;
    fSkirtTrim.scale.set(1.035, 1, 0.725);
    // Side hip accent / thigh-slit notch ribbon on outer thigh
    mkMesh(gTaperedBox(0.022, 0.04, 0.026, 0.044, 0.095), trimCol, 0.188, 0.455, 0.02, bd, trimEm, trimOpts);
    if (ln === 1 || ln === 6) {
      for (const s of [-1, 1]) {
        const fPlate = mkMesh(gTaperedBox(0.026, 0.145, 0.026, 0.155, 0.1), secCol, s * 0.196, 0.458, 0, bd, 0, METAL_STEEL);
        fPlate.rotation.z = s * 0.03;
      }
    }
  } else {
    const backTail = mkMesh(
      gTaperedBox(0.3, 0.026, 0.34, 0.028, 0.135),
      ln === 2 || ln === 4 ? secCol : ac,
      0,
      0.435,
      -0.136,
      bd,
      ae,
      CLOTH_OPTS
    );
    backTail.rotation.x = 0.06;
    mkMesh(gTaperedBox(0.33, 0.03, 0.35, 0.032, 0.022), trimCol, 0, 0.372, -0.142, bd, trimEm, trimOpts);
    for (const s of [-1, 1]) {
      const tassetCol = ln === 1 ? secCol : ln === 3 ? innerCol : ac;
      const tasset = mkMesh(
        gTaperedBox(0.03, 0.2, 0.034, 0.215, 0.115),
        tassetCol,
        s * 0.204,
        0.442,
        0,
        bd,
        ae,
        ln === 1 ? METAL_STEEL : CLOTH_OPTS
      );
      tasset.rotation.z = s * 0.07;
      const tTrim = mkMesh(
        gTaperedBox(0.034, 0.21, 0.038, 0.22, 0.022),
        ln === 3 ? secCol : trimCol,
        s * 0.208,
        0.388,
        0,
        bd,
        ln === 3 ? 0 : trimEm,
        ln === 3 ? CLOTH_OPTS : trimOpts
      );
      tTrim.rotation.z = s * 0.07;
    }
  }

  // Faceted tapered front waist tabard banner (sleek hip flap so shorts & legs stay cleanly visible)
  if (ln >= 0) {
    const tabard = mkMesh(
      gTaperedBox(f ? 0.086 : ln === 3 ? 0.106 : 0.094, 0.016, f ? 0.094 : ln === 3 ? 0.12 : 0.108, 0.018, f ? 0.105 : 0.118),
      secCol,
      0,
      f ? 0.452 : 0.446,
      f ? 0.142 : 0.146,
      bd,
      ae,
      CLOTH_OPTS
    );
    tabard.rotation.x = f ? -0.02 : -0.04;
    mkMesh(
      gTaperedBox(f ? 0.096 : ln === 3 ? 0.118 : 0.106, 0.02, f ? 0.1 : ln === 3 ? 0.126 : 0.114, 0.02, 0.02),
      trimCol,
      0,
      f ? 0.402 : 0.39,
      f ? 0.146 : 0.15,
      bd,
      trimEm,
      trimOpts
    );
  }

  // Crisp faceted waist sash + belt buckle & waist accessories sized to hug cinched waist
  mkMesh(
    gTaperedBox(f ? 0.355 : 0.395, f ? 0.255 : 0.275, f ? 0.385 : 0.42, f ? 0.272 : 0.292, f ? 0.072 : 0.082),
    theme.sash,
    0,
    0.538,
    0,
    bd,
    0,
    CLOTH_OPTS
  );
  mkMesh(
    gTaperedBox(ln === 1 ? (f ? 0.092 : 0.104) : f ? 0.078 : 0.088, 0.022, ln === 1 ? (f ? 0.1 : 0.116) : f ? 0.088 : 0.098, 0.024, f ? 0.056 : 0.064),
    trimCol,
    0,
    0.538,
    f ? 0.138 : 0.15,
    bd,
    trimEm,
    METAL_GOLD
  );
  mkMesh(gOcta(f ? 0.019 : 0.021, 0), theme.gem, 0, 0.538, f ? 0.152 : 0.166, bd, dimColor(theme.gem), { tex: 'none' });

  const zBelt = f ? 0.146 : 0.154;
  const xBelt = f ? 0.168 : 0.172;
  const yBeltAcc = f ? 0.468 : 0.435;
  if (ln === 3) {
    mkMesh(gGourd(0.22), 0xc88232, xBelt + 0.008, yBeltAcc, zBelt - 0.02, bd, 0, CLOTH_OPTS);
    mkMesh(gTaperedBox(0.048, 0.032, 0.056, 0.038, 0.074), secCol, -xBelt, yBeltAcc, zBelt, bd, 0, CLOTH_OPTS);
    mkMesh(gOcta(0.016, 0), 0x80ffbe, -xBelt, yBeltAcc + 0.02, zBelt + 0.022, bd, 0x20b070, { tex: 'none' });
  } else if (ln === 0) {
    mkMesh(gCyl(0.022, 0.022, 0.014, 6), 0x70f0ff, -xBelt, yBeltAcc, zBelt, bd, 0x1a88aa, { tex: 'none' }).rotation.x = Math.PI / 2;
    mkMesh(gTaperedBox(0.014, 0.014, 0.022, 0.016, 0.082), 0xd82838, -xBelt, yBeltAcc - 0.068, zBelt, bd, 0, CLOTH_OPTS);
  } else if (ln === 2) {
    mkMesh(gOcta(0.026, 0), 0x5ce8ff, -xBelt, yBeltAcc + 0.006, zBelt, bd, 0x1090d0, { tex: 'none' });
    mkMesh(gCyl(0.016, 0.016, 0.1, 6), secCol, xBelt + 0.006, yBeltAcc + 0.012, zBelt - 0.02, bd, 0, CLOTH_OPTS);
  } else if (ln === 4) {
    mkMesh(gCyl(0.028, 0.028, 0.014, 8), 0xffd23a, -xBelt, yBeltAcc + 0.005, zBelt, bd, 0x664400, METAL_GOLD).rotation.x = Math.PI / 2;
    mkMesh(gCyl(0.018, 0.018, 0.11, 6), 0x6e4420, xBelt + 0.006, yBeltAcc + 0.005, zBelt - 0.02, bd, 0, CLOTH_OPTS);
  } else if (ln === 5) {
    const apron = mkMesh(
      gTaperedBox(f ? 0.16 : 0.2, 0.014, f ? 0.172 : 0.22, 0.016, f ? 0.105 : 0.25),
      innerCol,
      0,
      f ? 0.456 : 0.36,
      zBelt + 0.014,
      bd,
      0,
      CLOTH_OPTS
    );
    apron.rotation.x = f ? -0.02 : -0.07;
    mkMesh(gTaperedBox(0.056, 0.036, 0.062, 0.04, 0.08), 0x784a24, xBelt + 0.004, yBeltAcc + 0.005, zBelt - 0.012, bd, 0, CLOTH_OPTS);
    mkMesh(gBox(0.036, 0.056, 0.014), trimCol, -xBelt, yBeltAcc, zBelt, bd, 0, trimOpts);
  } else if (ln === 6) {
    // Colossus: twin riveted waist armor plates + forge ember buckle
    for (const s of [-1, 1]) {
      mkMesh(gTaperedBox(0.064, 0.028, 0.072, 0.032, 0.095), secCol, s * (xBelt + 0.01), yBeltAcc, zBelt - 0.01, bd, 0, METAL_STEEL);
      mkMesh(gOcta(0.016, 0), theme.gem, s * (xBelt + 0.01), yBeltAcc + 0.01, zBelt + 0.02, bd, dimColor(theme.gem), { tex: 'none', roughness: 0.16 });
    }
  } else if (ln === 7) {
    // Lancer: silver hip guard medallion + flowing spear tassel
    mkMesh(gCyl(0.028, 0.028, 0.014, 6), trimCol, -xBelt, yBeltAcc + 0.005, zBelt, bd, trimEm, METAL_STEEL).rotation.x = Math.PI / 2;
    mkMesh(gTaperedBox(0.02, 0.014, 0.034, 0.018, 0.11), theme.gem, -xBelt, yBeltAcc - 0.075, zBelt, bd, dimColor(theme.gem), CLOTH_OPTS);
    mkMesh(gTaperedBox(0.048, 0.024, 0.056, 0.026, 0.08), secCol, xBelt + 0.008, yBeltAcc, zBelt - 0.012, bd, 0, METAL_STEEL);
  } else if (ln === 8) {
    // Gunner: brass shell cartridges along hip + leather side holster
    for (let k = 0; k < 3; k++) {
      mkMesh(gCyl(0.011, 0.011, 0.054, 6), trimCol, -xBelt + 0.022 - k * 0.022, yBeltAcc + 0.018, zBelt - 0.006, bd, trimEm, METAL_GOLD);
    }
    mkMesh(gTaperedBox(0.056, 0.038, 0.048, 0.034, 0.095), theme.sash, xBelt + 0.008, yBeltAcc - 0.01, zBelt - 0.012, bd, 0, CLOTH_OPTS);
    mkMesh(gCyl(0.016, 0.016, 0.026, 6), trimCol, xBelt + 0.008, yBeltAcc + 0.03, zBelt - 0.012, bd, trimEm, METAL_GOLD);
  } else if (ln === 9) {
    // Daoist: sacred brass bell + prayer bead tassel hanging on hip
    mkMesh(gCone(0.028, 0.048, 6), trimCol, -xBelt, yBeltAcc, zBelt, bd, trimEm, METAL_GOLD);
    mkMesh(gOcta(0.016, 0), theme.gem, -xBelt, yBeltAcc - 0.034, zBelt, bd, dimColor(theme.gem), { tex: 'none', roughness: 0.16 });
    for (let k = 0; k < 3; k++) {
      mkMesh(gOcta(0.016, 0), k === 1 ? theme.gem : trimCol, xBelt + 0.006, yBeltAcc + 0.018 - k * 0.036, zBelt - 0.008, bd, dimColor(theme.gem), { tex: 'none', roughness: 0.18 });
    }
  } else if (ln === 10) {
    // Brawler: crisp martial obi ribbons + brass fist emblem
    for (const s of [-1, 1]) {
      const knotRib = mkMesh(gTaperedBox(0.034, 0.014, 0.05, 0.014, f ? 0.12 : 0.18), s < 0 ? trimCol : ac, s * (xBelt - 0.022), f ? 0.44 : 0.37, zBelt + 0.008, bd, 0, CLOTH_OPTS);
      knotRib.rotation.z = s * 0.24;
    }
    mkMesh(gOcta(0.024, 0), theme.gem, -xBelt, yBeltAcc + 0.015, zBelt + 0.01, bd, dimColor(theme.gem), { tex: 'none', roughness: 0.16 });
  } else if (ln === 11) {
    // Shadow: ninja kunai hip pouch + twin sharp dark sash ribbons
    mkMesh(gTaperedBox(0.058, 0.032, 0.054, 0.028, 0.078), secCol, xBelt + 0.006, yBeltAcc + 0.005, zBelt - 0.01, bd, 0, CLOTH_OPTS);
    mkMesh(gCone(0.014, 0.054, 4), trimCol, xBelt - 0.004, yBeltAcc + 0.056, zBelt - 0.01, bd, trimEm, METAL_STEEL);
    mkMesh(gCone(0.014, 0.054, 4), trimCol, xBelt + 0.018, yBeltAcc + 0.054, zBelt - 0.016, bd, trimEm, METAL_STEEL).rotation.z = -0.2;
    const rib = mkMesh(gTaperedBox(0.02, 0.012, 0.036, 0.012, f ? 0.11 : 0.16), theme.gem, -xBelt, f ? 0.42 : 0.36, zBelt, bd, dimColor(theme.gem), CLOTH_OPTS);
    rib.rotation.z = -0.22;
  } else {
    mkMesh(gBox(0.034, 0.052, 0.014), trimCol, -xBelt, yBeltAcc, zBelt, bd, 0, CLOTH_OPTS);
  }

  h.body = bd;
  h.leg = [];
  h.arm = [];
  const bootVis = h.eqBoots;
  const bootRar = bootVis ? Math.max(0, Math.min(3, bootVis.rarity)) : -1;
  const bootPal = bootRar >= 0 ? GEAR_VISUAL_PALETTE[bootRar] : null;
  const bootCol = ln === 1 ? 0x2f251c : ln === 3 ? 0x423028 : bootPal ? bootPal.primary : 0x331f12;
  const bootTrim = bootPal ? bootPal.trim : trimCol;
  const bootTrimEm = bootPal ? bootPal.trimEm : trimEm;
  const bootTrimOpts = bootPal ? (bootRar >= 3 ? METAL_GOLD : bootRar >= 1 ? METAL_STEEL : CLOTH_OPTS) : CLOTH_OPTS;
  const bootGem = bootVis ? resolveGearAccentHex(bootVis, theme.gem) : theme.gem;
  const bootDetailLevel = Math.max(t, bootRar >= 0 ? bootRar : 0);

  const brVis = h.eqBracelet;
  const brRar = brVis ? Math.max(0, Math.min(3, brVis.rarity)) : -1;
  const brPal = brRar >= 0 ? GEAR_VISUAL_PALETTE[brRar] : null;
  const brGem = brVis ? resolveGearAccentHex(brVis, theme.gem) : theme.gem;
  const brOpts = brRar >= 3 ? METAL_GOLD : brRar >= 1 ? METAL_STEEL : CLOTH_OPTS;
  const pauldronLevel =
    ln === 1
      ? Math.max(2, t, armRar, skinRar)
      : ln === 3 || ln === -1
      ? skinRar >= 3
        ? 2
        : 0
      : Math.max(t >= 2 ? t : 0, skinRar >= 2 ? skinRar : 0, armRar >= 2 ? armRar : 0);

  for (const s of [-1, 1]) {
    if (f) {
      // Female legs: fitted hot-pants cuff + bare toned thighs + garter trim + thigh-high stockings + sleek boots
      const l = grp(bd, s * 0.108, 0.462, 0);
      const hotPantsCol = ln === -1 ? secCol : ln === 3 ? innerCol : 0x1a1624;
      const stockingCol = ln === 3 ? 0xf6eef8 : ln === 9 ? 0x231d32 : 0x181520;
      mkMesh(gOcta(0.068, 0), hotPantsCol, 0, 0, 0, l, 0, CLOTH_OPTS);
      // Fitted short pants leg cuff (0 .. -0.074)
      mkMesh(gTaperedBox(0.142, 0.142, 0.134, 0.134, 0.084), hotPantsCol, 0, -0.032, 0, l, 0, CLOTH_OPTS);
      // Bare sculpted thigh skin (-0.074 .. -0.205)
      mkMesh(gTaperedBox(0.13, 0.13, 0.108, 0.108, 0.138), SKN, 0, -0.138, 0, l, 0, SKIN_OPTS);
      // Garter lace cuff + outer thigh gem
      mkMesh(gTaperedBox(0.116, 0.116, 0.118, 0.118, 0.022), trimCol, 0, -0.202, 0, l, trimEm, trimOpts);
      mkMesh(gOcta(0.016, 0), bootGem, s * 0.062, -0.202, 0.018, l, dimColor(bootGem), { tex: 'none' });
      // Sleek thigh-high stockings (-0.205 .. -0.348)
      mkMesh(gTaperedBox(0.11, 0.11, 0.092, 0.092, 0.148), stockingCol, 0, -0.276, 0, l, 0, CLOTH_OPTS);
      if (bootDetailLevel >= 1 || ln === 1 || skinRar >= 1) {
        mkMesh(
          gTaperedBox(0.072, 0.026, 0.062, 0.024, 0.09),
          bootDetailLevel >= 1 ? bootTrim : secCol,
          0,
          -0.285,
          0.036,
          l,
          bootDetailLevel >= 1 ? bootTrimEm : 0,
          bootDetailLevel >= 1 ? bootTrimOpts : CLOTH_OPTS
        );
      }
      // Sleek fitted heeled boots
      mkMesh(gTaperedBox(0.098, 0.122, 0.114, 0.162, 0.102, 0, 0.016), bootCol, 0, -0.404, 0.016, l, 0, CLOTH_OPTS);
      if (bootRar >= 1 || skinRar >= 1 || t >= 2) {
        mkMesh(
          gCone(0.034, 0.064, 4),
          bootTrim,
          0,
          -0.402,
          0.116,
          l,
          bootTrimEm,
          bootTrimOpts
        ).rotation.x = Math.PI * 0.42;
      }
      mkMesh(gTaperedBox(0.112, 0.118, 0.12, 0.126, 0.034, 0, 0.005), bootTrim, 0, -0.348, 0, l, bootTrimEm, bootTrimOpts);
      if (bootRar >= 2 || skinRar >= 3) {
        const ankleWing = mkMesh(
          gTaperedBox(0.014, 0.06, 0.01, 0.034, 0.08),
          bootTrim,
          s * 0.078,
          -0.312,
          -0.016,
          l,
          bootTrimEm,
          bootTrimOpts
        );
        ankleWing.rotation.x = -0.35;
        ankleWing.rotation.z = -s * 0.32;
      }
      h.leg.push(l);
    } else {
      // Athletic male legs in fitted shorts + bare sculpted thighs/knees + sleek calf socks & boots
      const l = grp(bd, s * 0.112, 0.462, 0);
      const legCol = ln === 0 ? 0x1b1e2a : ln === 3 ? 0x284e42 : 0x262e45;
      const sockCol = ln === 3 ? 0xeef4f0 : ln === 9 ? 0x231d32 : 0x1a1e2b;
      mkMesh(gOcta(0.076, 0), legCol, 0, 0, 0, l, 0, CLOTH_OPTS);
      // Fitted shorts leg cuff (0 .. -0.104)
      mkMesh(gTaperedBox(0.15, 0.15, 0.142, 0.142, 0.112), legCol, 0, -0.048, 0, l, 0, CLOTH_OPTS);
      mkMesh(gTaperedBox(0.146, 0.146, 0.148, 0.148, 0.018), trimCol, 0, -0.102, 0, l, trimEm, trimOpts);
      // Bare sculpted leg (-0.102 .. -0.242)
      mkMesh(gTaperedBox(0.134, 0.134, 0.114, 0.114, 0.146), SKN, 0, -0.172, 0, l, 0, SKIN_OPTS);
      // Sleek calf socks & top cuff stripe (-0.242 .. -0.348)
      mkMesh(gTaperedBox(0.12, 0.12, 0.122, 0.122, 0.02), secCol, 0, -0.242, 0, l, 0, CLOTH_OPTS);
      mkMesh(gTaperedBox(0.116, 0.116, 0.108, 0.108, 0.114), sockCol, 0, -0.294, 0, l, 0, CLOTH_OPTS);
      if (bootDetailLevel >= 1 || ln === 1 || skinRar >= 1) {
        mkMesh(
          gTaperedBox(0.088, 0.034, 0.074, 0.03, 0.12),
          bootDetailLevel >= 1 ? bootTrim : secCol,
          0,
          -0.245,
          0.038,
          l,
          bootDetailLevel >= 1 ? bootTrimEm : 0,
          bootDetailLevel >= 1 ? bootTrimOpts : CLOTH_OPTS
        );
      }
      if (bootDetailLevel >= 2 || skinRar >= 2) {
        mkMesh(gOcta(0.02, 0), bootGem, 0, -0.185, 0.065, l, dimColor(bootGem), { tex: 'none' });
      }
      mkMesh(gTaperedBox(0.106, 0.136, 0.128, 0.178, 0.102, 0, 0.018), bootCol, 0, -0.404, 0.016, l, 0, CLOTH_OPTS);
      if (bootRar >= 1 || skinRar >= 1 || t >= 2) {
        mkMesh(
          gCone(0.034, 0.066, 4),
          bootTrim,
          0,
          -0.402,
          0.122,
          l,
          bootTrimEm,
          bootTrimOpts
        ).rotation.x = Math.PI * 0.42;
      }
      mkMesh(gTaperedBox(0.134, 0.142, 0.144, 0.15, 0.038, 0, 0.006), bootTrim, 0, -0.348, 0, l, bootTrimEm, bootTrimOpts);
      if (bootRar >= 2 || skinRar >= 3) {
        const ankleWing = mkMesh(
          gTaperedBox(0.014, 0.062, 0.01, 0.036, 0.082),
          bootTrim,
          s * 0.082,
          -0.31,
          -0.018,
          l,
          bootTrimEm,
          bootTrimOpts
        );
        ankleWing.rotation.x = -0.35;
        ankleWing.rotation.z = -s * 0.32;
      }
      h.leg.push(l);
    }

    // Arms: female disciples get chic off-shoulder straps + bare upper arms + sleek detached fitted gloves/bracers
    h.forearm = undefined;
    if (f) {
      const r = grp(bd, s * (0.222 * chestScale), 0.875, 0);
      const gloveCol = ln === -1 || ln === 2 || ln === 3 || ln === 9 ? secCol : ac;
      // Sleek bare upper arm skin
      mkMesh(gTaperedBox(0.112, 0.112, 0.098, 0.098, 0.134), SKN, 0, -0.114, 0, r, 0, SKIN_OPTS);
      // Fitted long forearm sleeve / fingerless glove (-0.178 .. -0.308)
      mkMesh(gTaperedBox(0.106, 0.106, 0.102, 0.102, 0.132), gloveCol, 0, -0.242, 0, r, ln === -1 ? 0 : ae, bodyOpts);
      // Upper detached sleeve trim band
      mkMesh(
        gTaperedBox(0.116, 0.116, 0.116, 0.116, 0.024),
        trimCol,
        0,
        -0.178,
        0,
        r,
        trimEm,
        trimOpts
      );
      if (armRar >= 1 || skinRar >= 1 || ln === 1 || ln === 6 || ln === 7 || ln === 8 || ln === 10 || ln === 11) {
        mkMesh(
          gTaperedBox(0.112, 0.112, 0.106, 0.106, 0.09),
          ln === 4 && s < 0 ? 0xffcf48 : ln === 11 ? secCol : trimCol,
          0,
          -0.238,
          0,
          r,
          ln === 11 ? 0 : trimEm,
          ln === 10 || ln === 11 ? CLOTH_OPTS : trimOpts
        );
        if (skinRar >= 2 || armEffectTier >= 2 || ln === 10 || ln === 6) {
          mkMesh(gOcta(0.017, 0), chestGemCol, s * 0.056, -0.235, 0.016, r, dimColor(chestGemCol), { tex: 'none' });
        }
      }
      // Wrist cuff
      mkMesh(
        gTaperedBox(0.108, 0.108, 0.104, 0.104, 0.032),
        ln === 3 ? secCol : trimCol,
        0,
        -0.3,
        0,
        r,
        ln === 3 ? 0 : trimEm,
        ln === 3 ? CLOTH_OPTS : trimOpts
      );
      // Sleek hand
      mkMesh(gTaperedBox(0.088, 0.08, 0.074, 0.068, 0.092), SKN, 0, -0.345, 0, r, 0, SKIN_OPTS);
      if (brPal) {
        const bangle = mkMesh(gTorus(0.068, 0.012, 4, 6), brPal.trim, 0, -0.318, 0, r, brPal.trimEm, brOpts);
        bangle.rotation.x = Math.PI / 2;
        mkMesh(gOcta(0.02, 0), brGem, s * 0.074, -0.318, 0.016, r, dimColor(brGem), { tex: 'none', roughness: 0.16 });
      }
      if (pauldronLevel >= 2) {
        const pld = mkMesh(
          gTaperedBox(0.132, 0.15, 0.168, 0.18, 0.054),
          ln === 1 ? secCol : trimCol,
          s * 0.014,
          0.034,
          0,
          r,
          ln === 1 ? 0 : trimEm,
          trimOpts
        );
        pld.rotation.z = -s * 0.24;
        if (pauldronLevel >= 3 || armRar >= 2 || skinRar >= 2) {
          const pldTop = mkMesh(
            gTaperedBox(0.1, 0.112, 0.136, 0.146, 0.032),
            ac,
            s * 0.008,
            0.064,
            0,
            r,
            ae,
            bodyOpts
          );
          pldTop.rotation.z = -s * 0.22;
          mkMesh(gCone(0.026, 0.072, 4), trimCol, s * 0.07, 0.082, 0, r, trimEm, trimOpts).rotation.z = -s * 0.46;
        }
        mkMesh(gTaperedBox(0.128, 0.128, 0.136, 0.136, 0.058), ac, 0, -0.018, 0, r, ae, bodyOpts);
      } else {
        // Sleek compact off-shoulder cap / strap
        mkMesh(gTaperedBox(0.124, 0.124, 0.122, 0.122, 0.052), ln === 3 ? secCol : ac, 0, -0.018, 0, r, ae, bodyOpts);
      }
      h.arm.push(r);
    } else {
      const r = grp(bd, s * (0.244 * chestScale), 0.875, 0);
      mkMesh(gTaperedBox(0.146, 0.146, 0.134, 0.134, 0.088), ac, 0, 0, 0, r, ae, bodyOpts);
      const sleeveWTop = 0.134;
      const sleeveWBot =
        ln === 2 || ln === 3 || ln === 9
          ? 0.176
          : ln === 10 || ln === 11
          ? 0.112
          : 0.142;
      mkMesh(gTaperedBox(sleeveWTop, sleeveWTop, sleeveWBot, sleeveWBot, 0.31), ac, 0, -0.152, 0, r, ae, bodyOpts);
      if (armRar >= 1 || skinRar >= 1 || ln === 1 || ln === 6 || ln === 7 || ln === 8 || ln === 10 || ln === 11) {
        mkMesh(
          gTaperedBox(0.126, 0.126, 0.116, 0.116, 0.126),
          ln === 4 && s < 0 ? 0xffcf48 : ln === 11 ? secCol : trimCol,
          0,
          -0.235,
          0,
          r,
          ln === 11 ? 0 : trimEm,
          ln === 10 || ln === 11 ? CLOTH_OPTS : trimOpts
        );
        if (skinRar >= 2 || armEffectTier >= 2 || ln === 10 || ln === 6) {
          mkMesh(gOcta(0.018, 0), chestGemCol, s * 0.062, -0.232, 0.018, r, dimColor(chestGemCol), { tex: 'none' });
        }
      }
      mkMesh(
        gTaperedBox(0.136, 0.136, sleeveWBot + 0.01, sleeveWBot + 0.01, 0.038),
        ln === 3 ? secCol : trimCol,
        0,
        -0.3,
        0,
        r,
        ln === 3 ? 0 : trimEm,
        ln === 3 ? CLOTH_OPTS : trimOpts
      );
      mkMesh(gTaperedBox(0.096, 0.088, 0.082, 0.074, 0.094), SKN, 0, -0.345, 0, r, 0, SKIN_OPTS);
      if (brPal) {
        const bangle = mkMesh(gTorus(0.076, 0.013, 4, 6), brPal.trim, 0, -0.318, 0, r, brPal.trimEm, brOpts);
        bangle.rotation.x = Math.PI / 2;
        mkMesh(gOcta(0.021, 0), brGem, s * 0.082, -0.318, 0.018, r, dimColor(brGem), { tex: 'none', roughness: 0.16 });
      }

      if (pauldronLevel >= 2) {
        const pld = mkMesh(
          gTaperedBox(0.144, 0.16, 0.184, 0.194, 0.062),
          ln === 1 ? secCol : trimCol,
          s * 0.015,
          0.036,
          0,
          r,
          ln === 1 ? 0 : trimEm,
          trimOpts
        );
        pld.rotation.z = -s * 0.25;
        if (pauldronLevel >= 3 || armRar >= 2 || skinRar >= 2) {
          const pldTop = mkMesh(
            gTaperedBox(0.11, 0.122, 0.148, 0.158, 0.034),
            ac,
            s * 0.008,
            0.068,
            0,
            r,
            ae,
            bodyOpts
          );
          pldTop.rotation.z = -s * 0.22;
          mkMesh(gCone(0.028, 0.076, 4), trimCol, s * 0.076, 0.088, 0, r, trimEm, trimOpts).rotation.z = -s * 0.46;
        }
        mkMesh(gTaperedBox(0.14, 0.14, 0.15, 0.15, 0.072), ac, 0, -0.015, 0, r, ae, bodyOpts);
      } else if (ln === 3) {
        mkMesh(gTaperedBox(0.144, 0.144, 0.16, 0.16, 0.064), secCol, 0, 0, 0, r, 0, CLOTH_OPTS);
      } else {
        mkMesh(gTaperedBox(0.138, 0.138, 0.148, 0.148, 0.07), ac, 0, -0.012, 0, r, ae, bodyOpts);
      }
      h.arm.push(r);
    }
  }

  // Sculpted 6-sided chiseled low-poly head with adorable chubby plump cheeks
  const hairCol = h.master
    ? f
      ? 0x221814
      : 0xe4e0d8
    : activeCharSkin?.hairCol != null
    ? activeCharSkin.hairCol
    : HAIR_COLOR_PALETTE[hairColorIdx];
  const browCol = hairColorIdx === 5 ? 0x9e9a92 : hairCol;
  const irisCol = EYE_COLOR_PALETTE[eyeColorIdx];
  const irisGlow = t >= 3 ? EYE_COLOR_GLOW[eyeColorIdx] : 0;

  mkMesh(gLowPolyHead(f ? 0.425 : 0.43, f ? 0.372 : 0.376, f ? 0.398 : 0.402, 0.68), SKN, 0, 1.19, 0, bd, 0, SKIN_OPTS);
  const zEye = f ? 0.168 : 0.17;
  const zBrow = f ? 0.172 : 0.174;
  const eyeScaleY = browStyle === 1 ? 0.88 : browStyle === 2 ? 1.06 : 1;
  const browY = browStyle === 2 ? 1.26 : browStyle === 1 ? 1.248 : 1.254;
  const browTilt =
    browStyle === 0
      ? f ? 0.12 : 0.06
      : browStyle === 1
      ? -0.2
      : browStyle === 2
      ? 0.16
      : 0.04;
  const browThick = browStyle === 3 ? 0.015 : browStyle === 1 ? 0.012 : 0.01;
  const blushW = faceStyle === 1 ? 0.062 : 0.05;
  const mouthW = faceStyle === 1 ? 0.058 : faceStyle === 2 ? 0.036 : 0.046;
  const mouthCol = faceStyle === 1 ? 0xb85242 : faceStyle === 2 ? 0x8f4338 : 0xa44b3c;

  for (const s of [-1, 1]) {
    const ear = mkMesh(gOcta(0.046, 0), SKN, s * (f ? 0.21 : 0.212), 1.186, -0.01, bd, 0, SKIN_OPTS);
    ear.scale.set(0.5, 1.04, 0.54);

    const lash = mkMesh(gTaperedBox(0.072, 0.01, 0.058, 0.01, 0.012), 0x1a120c, s * 0.068, 1.224, zEye + 0.003, bd, 0, HAIR_OPTS);
    lash.rotation.z = browStyle === 1 ? -s * 0.12 : f ? s * 0.09 : s * 0.02;
    lash.rotation.x = -0.05;

    const sclera = mkMesh(gTaperedBox(0.062, 0.009, 0.052, 0.009, 0.05 * eyeScaleY), 0xffffff, s * 0.068, 1.196, zEye, bd, 0, { tex: 'none' });
    sclera.rotation.x = -0.05;

    const iris = mkMesh(
      gTaperedBox(0.044, 0.01, 0.036, 0.01, 0.046 * eyeScaleY),
      irisCol,
      s * 0.068,
      1.194,
      zEye + 0.003,
      bd,
      irisGlow,
      { tex: 'none', roughness: 0.2 }
    );
    iris.rotation.x = -0.05;

    mkMesh(gOcta(0.009, 0), 0xffffff, s * 0.076, 1.206, zEye + 0.009, bd, 0xffffff, { tex: 'none' });

    const br = mkMesh(gTaperedBox(0.072, browThick, 0.054, browThick, 0.012), browCol, s * 0.07, browY, zBrow, bd, 0, HAIR_OPTS);
    br.rotation.z = s * browTilt;
    br.rotation.x = -0.05;

    const blush = mkMesh(gTaperedBox(blushW, 0.006, blushW * 0.78, 0.006, 0.028), blushCol, s * 0.092, 1.148, zEye - 0.006, bd, 0, SKIN_OPTS);
    blush.rotation.x = -0.04;
  }
  const nose = mkMesh(gCone(0.016, 0.032, 3), noseCol, 0, 1.166, zEye + 0.006, bd, 0, SKIN_OPTS);
  nose.rotation.x = Math.PI * 0.36;
  const mouth = mkMesh(gTaperedBox(mouthW, 0.01, mouthW * 0.7, 0.01, 0.011), mouthCol, 0, 1.112, zEye - 0.005, bd, 0, SKIN_OPTS);
  mouth.rotation.x = -0.04;

  // Optional individualized face accents (visible when not covered by shadow ninja mask)
  if (ln !== 11 && !h.master) {
    if (faceMark === 1) {
      // Cute beauty mark beneath left eye
      mkMesh(gOcta(0.007, 0), 0x2c1b14, 0.088, 1.162, zEye + 0.001, bd, 0, HAIR_OPTS);
    } else if (faceMark === 2) {
      if (f) {
        // Delicate Xianxia forehead cinnabar / spirit petal mark
        mkMesh(gOcta(0.012, 0), theme.gem, 0, 1.268, zBrow + 0.006, bd, dimColor(theme.gem), { tex: 'none', roughness: 0.24 });
      } else {
        // Small diagonal cheek scar
        const scar = mkMesh(gTaperedBox(0.009, 0.008, 0.007, 0.006, 0.042), noseCol, -0.094, 1.158, zEye - 0.002, bd, 0, SKIN_OPTS);
        scar.rotation.z = 0.58;
      }
    }
  }

  // Signature profession face/head accents (visible cleanly with or without helm!)
  if (ln === 11 && !h.master) {
    // Shadow Assassin: sleek lower-face ninja shadow mask leaving eyes crisp & expressive
    mkMesh(gTaperedBox(f ? 0.28 : 0.286, 0.088, f ? 0.22 : 0.226, 0.078, 0.105), secCol, 0, 1.124, zEye - 0.028, bd, 0, CLOTH_OPTS);
    mkMesh(gTaperedBox(f ? 0.286 : 0.292, 0.092, f ? 0.282 : 0.288, 0.09, 0.016), trimCol, 0, 1.168, zEye - 0.024, bd, trimEm, CLOTH_OPTS);
  }
  if (ln === 8 && !h.master) {
    // Gunner: brass aviator goggles resting neatly above eyebrows on forehead
    mkMesh(gCyl(0.232, 0.236, 0.026, 6), theme.sash, 0, 1.298, -0.008, bd, 0, CLOTH_OPTS).rotation.y = Math.PI / 6;
    for (const s of [-1, 1]) {
      const rim = mkMesh(gTorus(0.05, 0.012, 4, 8), trimCol, s * 0.082, 1.304, zEye + 0.048, bd, trimEm, METAL_GOLD);
      rim.rotation.y = s * 0.14;
      const lens = mkMesh(gCyl(0.042, 0.042, 0.014, 8), theme.gem, s * 0.082, 1.304, zEye + 0.05, bd, dimColor(theme.gem), { tex: 'none', roughness: 0.1 });
      lens.rotation.x = Math.PI / 2;
      lens.rotation.z = -s * 0.14;
    }
  }

  if (h.master && !f) {
    const beard = mkMesh(gCone(0.046, 0.16, 4), hairCol, 0, 1.03, zEye - 0.008, bd, 0, HAIR_OPTS);
    beard.rotation.x = Math.PI - 0.14;
    for (const s of [-1, 1]) {
      const stache = mkMesh(gCone(0.016, 0.075, 4), hairCol, s * 0.038, 1.13, zEye + 0.004, bd, 0, HAIR_OPTS);
      stache.rotation.z = -s * 1.18;
      stache.rotation.y = s * 0.2;
    }
  }

  h.cp = buildLineageBackMount(bd, !!h.master, f, t, ln, theme, trimCol, trimEm, trimOpts);

  // Crisp sculpted 6-sided faceted hair crown, hexagonal back volume & varied bangs/cheek locks
  mkMesh(gLowPolyHead(f ? 0.45 : 0.456, 0.245, f ? 0.432 : 0.438, 0.94), hairCol, 0, 1.298, -0.016, bd, 0, HAIR_OPTS);
  const backShell = mkMesh(
    gCyl(f ? 0.205 : 0.208, f ? 0.184 : 0.188, 0.215, 6),
    hairCol,
    0,
    1.206,
    -0.082,
    bd,
    0,
    HAIR_OPTS
  );
  backShell.rotation.y = Math.PI / 6;
  backShell.scale.z = 0.72;
  backShell.rotation.x = 0.08;

  // Varied front bangs matching hairstyle silhouette
  if (hairStyleIdx === 3 || hairStyleIdx === 7 || hairStyleIdx === 8) {
    // Side-parted / wavy curtain bangs sweeping gracefully
    for (const s of [-1, 1]) {
      const curtain = mkMesh(
        gTaperedBox(0.146, 0.046, 0.078, 0.036, 0.098),
        hairCol,
        s * (hairStyleIdx === 3 ? (s > 0 ? 0.122 : 0.078) : 0.114),
        1.302,
        0.152,
        bd,
        0,
        HAIR_OPTS
      );
      curtain.rotation.z = s * 0.34;
      curtain.rotation.y = -s * 0.22;
    }
  } else if (f && (hairStyleIdx === 2 || hairStyleIdx === 5 || hairStyleIdx === 9)) {
    // Bold asymmetrical side-swept bangs
    const sweepMain = mkMesh(gTaperedBox(0.19, 0.044, 0.11, 0.034, 0.076), hairCol, 0.036, 1.318, 0.15, bd, 0, HAIR_OPTS);
    sweepMain.rotation.z = -0.28;
    sweepMain.rotation.y = 0.16;
    const sideTip = mkMesh(gCone(0.028, 0.088, 4), hairCol, -0.11, 1.292, 0.162, bd, 0, HAIR_OPTS);
    sideTip.rotation.set(Math.PI - 0.18, 0, 0.34);
  } else if (f && hairStyleIdx === 1) {
    // Soft wispy straight bangs for twin-tails / odango
    for (const bx of [-0.076, 0, 0.076]) {
      mkMesh(gTaperedBox(0.068, 0.036, 0.056, 0.028, 0.052), hairCol, bx, 1.318, 0.156, bd, 0, HAIR_OPTS).rotation.x = -0.14;
    }
  } else {
    for (const s of [-1, 1]) {
      const bang = mkMesh(gTaperedBox(0.132, 0.042, 0.088, 0.032, 0.056), hairCol, s * 0.084, 1.326, 0.14, bd, 0, HAIR_OPTS);
      bang.rotation.z = s * 0.24;
      bang.rotation.y = -s * 0.16;
    }
    const centerBang = mkMesh(gCone(0.022, hairStyleIdx === 2 ? 0.048 : 0.07, 4), hairCol, hairStyleIdx === 5 ? 0.026 : 0, 1.314, 0.184, bd, 0, HAIR_OPTS);
    centerBang.rotation.x = Math.PI - 0.22;
    if (hairStyleIdx === 5) centerBang.rotation.z = -0.2;
  }

  for (const s of [-1, 1]) {
    // Cheek-framing side locks (customized by hairstyle)
    const lockLen = f
      ? hairStyleIdx === 9
        ? 0.145
        : hairStyleIdx === 3
        ? 0.245
        : hairStyleIdx === 6 || hairStyleIdx === 8
        ? 0.285
        : 0.21
      : hairStyleIdx === 2
      ? 0.11
      : hairStyleIdx === 5
      ? 0.2
      : 0.17;
    const lockW = f && (hairStyleIdx === 3 || hairStyleIdx === 8) ? 0.062 : hairStyleIdx === 9 ? 0.034 : 0.044;
    const lock = mkMesh(gTaperedBox(lockW, 0.054, 0.024, 0.026, lockLen), hairCol, s * (f ? 0.198 : 0.201), 1.24 - lockLen * 0.45, 0.056, bd, 0, HAIR_OPTS);
    lock.rotation.z = s * (hairStyleIdx === 3 ? -0.06 : 0.08);
  }

  const helmVis = h.eqHelm;
  const helmRar = helmVis ? Math.max(0, Math.min(3, helmVis.rarity)) : -1;
  const helmPal = helmRar >= 0 ? GEAR_VISUAL_PALETTE[helmRar] : null;
  const helmGem = helmVis ? resolveGearAccentHex(helmVis, theme.gem) : theme.gem;
  const helmOpts = helmRar >= 3 ? METAL_GOLD : helmRar >= 1 ? METAL_STEEL : CLOTH_OPTS;

  if (f) {
    // 10 distinct sculpted female hairstyles clearly visible from both front portrait & combat views
    const hasLongBack = hairStyleIdx === 0 || hairStyleIdx === 5 || hairStyleIdx === 6 || hairStyleIdx === 8;
    if (hasLongBack) {
      const len = hairStyleIdx === 6 ? 0.56 : hairStyleIdx === 8 ? 0.5 : 0.46;
      const wTop = hairStyleIdx === 6 ? 0.4 : hairStyleIdx === 8 ? 0.42 : 0.34;
      const longHair = mkMesh(gTaperedBox(wTop, 0.095, wTop + 0.08, 0.075, len), hairCol, 0, 1.01 - (len - 0.45) * 0.4, -0.194, bd, 0, HAIR_OPTS);
      longHair.rotation.x = 0.05;
      for (const s of [-1, 1]) {
        const tip = mkMesh(gCone(0.058, 0.125, 4), hairCol, s * (wTop * 0.34), 0.728 - (len - 0.45) * 0.72, -0.204, bd, 0, HAIR_OPTS);
        tip.scale.z = 0.55;
        tip.rotation.x = Math.PI;
        tip.rotation.z = s * 0.08;
      }
      if (hairStyleIdx === 6) {
        // Long waist-length side drapes peeking cleanly past neck & bust shoulders
        for (const s of [-1, 1]) {
          const drape = mkMesh(gTaperedBox(0.054, 0.064, 0.042, 0.048, 0.32), hairCol, s * 0.184, 0.94, 0.052, bd, 0, HAIR_OPTS);
          drape.rotation.z = s * 0.06;
        }
      }
    } else if (hairStyleIdx === 3) {
      // Shoulder-length curved Xianxia bob
      const bobBack = mkMesh(gTaperedBox(0.39, 0.11, 0.44, 0.095, 0.24), hairCol, 0, 1.09, -0.17, bd, 0, HAIR_OPTS);
      bobBack.rotation.x = 0.04;
      for (const s of [-1, 1]) {
        mkMesh(gTaperedBox(0.078, 0.08, 0.098, 0.072, 0.21), hairCol, s * 0.19, 1.08, -0.015, bd, 0, HAIR_OPTS).rotation.z = -s * 0.12;
      }
    } else if (hairStyleIdx === 4) {
      // Mid nape panel + thick segmented twin front braids resting cleanly over chest shoulders
      mkMesh(gTaperedBox(0.32, 0.085, 0.34, 0.065, 0.22), hairCol, 0, 1.1, -0.18, bd, 0, HAIR_OPTS);
      for (const s of [-1, 1]) {
        const braid = mkMesh(gCyl(0.04, 0.026, 0.36, 6), hairCol, s * 0.186, 0.985, 0.098, bd, 0, HAIR_OPTS);
        braid.rotation.z = s * 0.08;
        braid.rotation.x = -0.12;
        mkMesh(gCyl(0.036, 0.036, 0.024, 6), secCol, s * 0.196, 0.878, 0.116, bd, 0, CLOTH_OPTS);
        mkMesh(gOcta(0.024, 0), theme.gem, s * 0.2, 0.848, 0.122, bd, dimColor(theme.gem), { tex: 'none' });
      }
    }

    const pinCol = helmPal ? (helmRar >= 3 ? 0xffd23a : helmPal.trim) : trimCol;
    const pinEm = helmPal ? helmPal.trimEm : trimEm;

    if (hairStyleIdx === 1) {
      // Twin Odango Buns + long curved twin-tails framing both sides cleanly from front view
      for (const s of [-1, 1]) {
        mkMesh(gCyl(0.054, 0.07, 0.092, 6), hairCol, s * 0.168, 1.4, -0.04, bd, 0, HAIR_OPTS);
        mkMesh(gOcta(0.026, 0), ln === 3 ? 0xff8ad4 : theme.gem, s * 0.204, 1.408, -0.03, bd, dimColor(ln === 3 ? 0xff8ad4 : theme.gem), { tex: 'none' });
        const twinTail = mkMesh(gTaperedBox(0.074, 0.068, 0.052, 0.046, 0.44), hairCol, s * 0.226, 1.16, -0.03, bd, 0, HAIR_OPTS);
        twinTail.rotation.z = -s * 0.12;
        mkMesh(gCone(0.036, 0.11, 4), hairCol, s * 0.254, 0.905, -0.03, bd, 0, HAIR_OPTS).rotation.set(Math.PI, 0, -s * 0.1);
      }
    } else if (hairStyleIdx === 2) {
      // Sleek high swept side-angled ponytail peeking past shoulder in front portrait
      mkMesh(gCyl(0.052, 0.064, 0.072, 6), trimCol, -0.03, 1.385, -0.14, bd, trimEm, CLOTH_OPTS).rotation.x = 0.58;
      const tail = mkMesh(gTaperedBox(0.124, 0.088, 0.068, 0.048, 0.48), hairCol, -0.12, 1.16, -0.22, bd, 0, HAIR_OPTS);
      tail.rotation.x = 0.28;
      tail.rotation.z = -0.26;
      const tip = mkMesh(gCone(0.046, 0.13, 4), hairCol, -0.185, 0.905, -0.275, bd, 0, HAIR_OPTS);
      tip.rotation.x = Math.PI - 0.16;
      tip.rotation.z = -0.22;
    } else if (hairStyleIdx === 5) {
      // Asymmetric right side bun + long glossy wave draping down right shoulder in front
      mkMesh(gCyl(0.06, 0.08, 0.098, 6), hairCol, 0.155, 1.34, -0.085, bd, 0, HAIR_OPTS).rotation.z = -0.5;
      mkMesh(gTaperedBox(0.034, 0.012, 0.048, 0.012, 0.2), secCol, 0.19, 1.21, -0.105, bd, 0, CLOTH_OPTS).rotation.z = -0.18;
      mkMesh(gCyl(0.009, 0.009, 0.24, 4), pinCol, 0.155, 1.35, -0.085, bd, pinEm, METAL_GOLD).rotation.z = 0.85;
      const sideWave = mkMesh(gTaperedBox(0.068, 0.07, 0.048, 0.046, 0.32), hairCol, 0.188, 1.01, 0.058, bd, 0, HAIR_OPTS);
      sideWave.rotation.z = -0.08;
    } else if (hairStyleIdx === 6) {
      // Half-up flowing loop + ornate double hairpin
      mkMesh(gCyl(0.048, 0.064, 0.075, 6), hairCol, 0, 1.39, -0.12, bd, 0, HAIR_OPTS).rotation.x = 0.45;
      mkMesh(gCyl(0.009, 0.009, 0.34, 4), pinCol, 0, 1.395, -0.12, bd, pinEm, METAL_GOLD).rotation.z = 1.48;
    } else if (hairStyleIdx === 7) {
      // Double-loop noble Phoenix chignon + dangling temple hair tassels
      for (const s of [-1, 1]) {
        const loop = mkMesh(gTorus(0.064, 0.028, 5, 8), hairCol, s * 0.092, 1.41, -0.092, bd, 0, HAIR_OPTS);
        loop.rotation.y = s * 0.4;
        mkMesh(gTaperedBox(0.032, 0.032, 0.022, 0.022, 0.22), hairCol, s * 0.212, 1.07, 0.04, bd, 0, HAIR_OPTS);
        mkMesh(gOcta(0.018, 0), pinCol, s * 0.216, 0.955, 0.042, bd, pinEm, METAL_GOLD);
      }
      mkMesh(gCyl(0.009, 0.009, 0.36, 4), pinCol, 0, 1.42, -0.092, bd, pinEm, METAL_GOLD).rotation.z = 1.32;
    } else if (hairStyleIdx === 8) {
      // Voluminous wavy curls framing shoulders & chest + playful top ahoge curl
      const ahoge = mkMesh(gCone(0.022, 0.095, 4), hairCol, 0.02, 1.46, 0.02, bd, 0, HAIR_OPTS);
      ahoge.rotation.z = -0.45;
      for (const s of [-1, 1]) {
        mkMesh(gCyl(0.048, 0.06, 0.14, 6), hairCol, s * 0.205, 1.13, 0.04, bd, 0, HAIR_OPTS).rotation.z = -s * 0.18;
        mkMesh(gCyl(0.056, 0.042, 0.15, 6), hairCol, s * 0.215, 1.01, 0.056, bd, 0, HAIR_OPTS).rotation.z = s * 0.14;
        mkMesh(gOcta(0.022, 0), theme.gem, s * 0.195, 1.24, 0.088, bd, dimColor(theme.gem), { tex: 'none' });
      }
    } else if (hairStyleIdx === 9) {
      // Chic short layered pixie / wolf-cut with spiky top & textured nape
      for (const [sx, sy, sz, rx, rz] of [
        [-0.04, 1.44, 0.02, 0.22, 0.28],
        [0.06, 1.43, -0.01, 0.16, -0.42],
        [0, 1.41, -0.12, -0.45, 0],
        [-0.12, 1.35, -0.06, -0.15, 0.65],
        [0.12, 1.35, -0.06, -0.15, -0.65],
      ]) {
        const sp = mkMesh(gCone(0.052, 0.125, 4), hairCol, sx, sy, sz, bd, 0, HAIR_OPTS);
        sp.rotation.set(rx, 0, rz);
      }
      mkMesh(gTaperedBox(0.32, 0.082, 0.35, 0.065, 0.16), hairCol, 0, 1.12, -0.175, bd, 0, HAIR_OPTS);
    } else if (hairStyleIdx === 0) {
      // Classic high bun + crossed hairpins
      mkMesh(gCyl(0.062, 0.086, 0.108, 6), hairCol, 0, 1.41, -0.08, bd, 0, HAIR_OPTS);
      mkMesh(gCyl(0.009, 0.009, 0.36, 4), pinCol, 0, 1.42, -0.08, bd, pinEm, METAL_GOLD).rotation.z = 1.25;
    } else if (hairStyleIdx === 3) {
      // Cute side hairclip on bob
      mkMesh(gOcta(0.026, 0), pinCol, -0.165, 1.335, 0.095, bd, pinEm, METAL_GOLD);
    }

    if (!helmPal) {
      for (const s of [-1, 1]) {
        mkMesh(gOcta(0.024, 0), theme.gem, s * 0.172, 1.37, 0.032, bd, dimColor(theme.gem), { tex: 'none' });
      }
      const circlet = mkMesh(gCyl(0.228, 0.236, 0.034, 6), trimCol, 0, 1.344, -0.01, bd, trimEm, CLOTH_OPTS);
      circlet.rotation.y = Math.PI / 6;
      circlet.rotation.x = -0.12;
      if (skinRar >= 1) {
        mkMesh(gOcta(0.03, 0), theme.gem, 0, 1.348, 0.222, bd, dimColor(theme.gem), { tex: 'none' });
      }
    }
  } else {
    // 8 distinct sculpted male hairstyles
    if (hairStyleIdx === 0 || hairStyleIdx === 4) {
      // Classic topknot (style 4 also adds long flowing back hair)
      mkMesh(gCyl(0.052, 0.07, 0.086, 6), hairCol, 0, 1.43, -0.024, bd, 0, HAIR_OPTS);
      if (hairStyleIdx === 4) {
        mkMesh(gTaperedBox(0.32, 0.086, 0.36, 0.068, 0.42), hairCol, 0, 1.0, -0.194, bd, 0, HAIR_OPTS).rotation.x = 0.06;
      }
    } else if (hairStyleIdx === 1) {
      // High warrior ponytail
      mkMesh(gCyl(0.048, 0.062, 0.075, 6), hairCol, 0, 1.42, -0.085, bd, 0, HAIR_OPTS);
      const pony = mkMesh(gTaperedBox(0.098, 0.072, 0.048, 0.038, 0.34), hairCol, 0, 1.32, -0.24, bd, 0, HAIR_OPTS);
      pony.rotation.x = 0.56;
    } else if (hairStyleIdx === 2) {
      // Spiky dynamic short warrior hair
      for (const [sx, sy, sz, rx, rz] of [
        [0, 1.45, 0.04, 0.4, 0],
        [-0.09, 1.42, 0.01, 0.25, 0.5],
        [0.09, 1.42, 0.01, 0.25, -0.5],
        [-0.06, 1.41, -0.11, -0.45, 0.32],
        [0.06, 1.41, -0.11, -0.45, -0.32],
      ]) {
        const sp = mkMesh(gCone(0.056, 0.14, 4), hairCol, sx, sy, sz, bd, 0, HAIR_OPTS);
        sp.rotation.set(rx, 0, rz);
      }
    } else if (hairStyleIdx === 3) {
      // Side-parted swept hair with neat mid nape
      mkMesh(gTaperedBox(0.28, 0.08, 0.32, 0.06, 0.19), hairCol, 0, 1.11, -0.18, bd, 0, HAIR_OPTS);
      const sweep = mkMesh(gTaperedBox(0.18, 0.065, 0.12, 0.045, 0.11), hairCol, 0.06, 1.4, 0.07, bd, 0, HAIR_OPTS);
      sweep.rotation.z = -0.34;
    } else if (hairStyleIdx === 5) {
      // Shaggy wolf-cut mid hair with flared nape tips
      mkMesh(gTaperedBox(0.36, 0.095, 0.41, 0.08, 0.24), hairCol, 0, 1.07, -0.175, bd, 0, HAIR_OPTS);
      for (const s of [-1, 1]) {
        const flick = mkMesh(gCone(0.044, 0.12, 4), hairCol, s * 0.18, 1.02, -0.14, bd, 0, HAIR_OPTS);
        flick.rotation.set(-0.3, 0, -s * 0.65);
      }
    } else if (hairStyleIdx === 6) {
      // Low calm scholar nape bun
      mkMesh(gCyl(0.054, 0.072, 0.095, 6), hairCol, 0, 1.18, -0.22, bd, 0, HAIR_OPTS).rotation.x = Math.PI / 2;
    } else {
      // Style 7: Wild voluminous swept-up mane
      for (const [sx, sy, sz, rx, rz, rad, len] of [
        [0, 1.45, -0.02, -0.35, 0, 0.085, 0.18],
        [-0.12, 1.4, -0.05, -0.2, 0.62, 0.068, 0.15],
        [0.12, 1.4, -0.05, -0.2, -0.62, 0.068, 0.15],
        [0, 1.36, -0.19, -0.95, 0, 0.092, 0.21],
      ]) {
        const sp = mkMesh(gCone(rad, len, 4), hairCol, sx, sy, sz, bd, 0, HAIR_OPTS);
        sp.rotation.set(rx, 0, rz);
      }
    }

    if (!helmPal) {
      const hb = mkMesh(gCyl(0.228, 0.234, 0.038, 6), ln === 0 ? ac : ln === 3 ? secCol : trimCol, 0, 1.272, -0.01, bd, trimEm, CLOTH_OPTS);
      hb.rotation.y = Math.PI / 6;
      const hasTopknot = hairStyleIdx === 0 || hairStyleIdx === 4;
      if (hasTopknot && (t >= 2 || h.master || ln === 2 || ln === 4 || skinRar >= 1)) {
        mkMesh(gCyl(0.068, 0.084, 0.088, 6), trimCol, 0, 1.43, -0.024, bd, trimEm, METAL_GOLD);
        mkMesh(gOcta(0.03, 0), theme.gem, 0, 1.272, 0.218, bd, dimColor(theme.gem), { tex: 'none' });
        mkMesh(gCyl(0.009, 0.009, 0.29, 4), trimCol, 0, 1.448, -0.024, bd, trimEm, METAL_GOLD).rotation.z = Math.PI / 2;
      } else if (t >= 2 || h.master || ln === 2 || ln === 4 || skinRar >= 1) {
        mkMesh(gOcta(0.03, 0), theme.gem, 0, 1.272, 0.218, bd, dimColor(theme.gem), { tex: 'none' });
      }
      if (ln === 2 && skinRar >= 1) {
        for (const s of [-1, 1]) {
          const arcPin = mkMesh(gCone(0.018, 0.09, 4), trimCol, s * 0.11, 1.454, 0.01, bd, trimEm, METAL_GOLD);
          arcPin.rotation.z = -s * 0.42;
        }
      }
      if (ln === 6) {
        // Colossus: twin battle forehead horn tabs
        for (const s of [-1, 1]) {
          const horn = mkMesh(gCone(0.024, 0.09, 4), trimCol, s * 0.16, 1.335, 0.136, bd, trimEm, METAL_GOLD);
          horn.rotation.z = -s * 0.56;
          horn.rotation.x = 0.2;
        }
      } else if (ln === 7) {
        // Lancer: crisp sky-lancer plume crest on top
        const plume = mkMesh(gCone(0.044, 0.19, 4), theme.gem, 0, 1.54, -0.05, bd, dimColor(theme.gem), CLOTH_OPTS);
        plume.rotation.x = -0.35;
      } else if (ln === 9) {
        // Daoist: tall sacred lotus crown
        mkMesh(gCyl(0.078, 0.094, 0.136, 6), secCol, 0, 1.465, -0.024, bd, 0, CLOTH_OPTS);
        mkMesh(gTorus(0.088, 0.014, 4, 6), trimCol, 0, 1.44, -0.024, bd, trimEm, METAL_GOLD).rotation.x = Math.PI / 2;
      } else if (ln === 10) {
        // Brawler: side-knotted martial bandana bow
        mkMesh(gOcta(0.034, 0), ac, 0.21, 1.28, -0.01, bd, 0, CLOTH_OPTS);
      }
      const bandTail = mkMesh(gTaperedBox(0.034, 0.014, 0.052, 0.012, 0.2), ln === 0 ? ac : secCol, -0.07, 1.168, -0.228, bd, 0, CLOTH_OPTS);
      bandTail.rotation.x = 0.2;
      bandTail.rotation.z = -0.14;
    }
  }

  if (helmPal) {
    const hPrimary = ln >= 0 ? theme.primary : helmPal.primary;
    const hTrim = helmRar >= 3 ? 0xffd23a : ln >= 0 && helmRar === 0 ? theme.secondary : helmPal.trim;
    if (f) {
      // Female headgear always renders as an ornate tiara / battle diadem + side wings so hairstyle stays visible
      const hBand = mkMesh(gCyl(0.232, 0.24, 0.038, 6), hTrim, 0, 1.34, -0.01, bd, helmPal.trimEm, helmOpts);
      hBand.rotation.y = Math.PI / 6;
      hBand.rotation.x = -0.12;
      mkMesh(gOcta(helmRar >= 2 ? 0.038 : 0.03, 0), helmGem, 0, 1.346, 0.222, bd, dimColor(helmGem), { tex: 'none', roughness: 0.16 });
      if (helmRar >= 1) {
        // V-shaped tiara diadem arch across forehead
        for (const s of [-1, 1]) {
          const arc = mkMesh(gTaperedBox(0.115, 0.016, 0.068, 0.014, 0.032), hTrim, s * 0.062, 1.364, 0.194, bd, helmPal.trimEm, helmOpts);
          arc.rotation.z = s * 0.34;
          const wing = mkMesh(
            gTaperedBox(0.034, 0.016, 0.062, 0.02, helmRar >= 2 ? 0.18 : 0.13),
            ln === 3 ? secCol : hTrim,
            s * 0.238,
            1.36,
            -0.012,
            bd,
            ln === 3 ? 0 : helmPal.trimEm,
            ln === 3 ? CLOTH_OPTS : helmOpts
          );
          wing.rotation.z = -s * 0.38;
          wing.rotation.y = s * 0.24;
        }
      }
      if (helmRar >= 3) {
        mkMesh(gCone(0.032, 0.095, 4), 0xffd23a, 0, 1.404, 0.206, bd, 0x664400, METAL_GOLD);
      }
    } else if (helmRar === 0) {
      if (ln === 3) {
        const hBand = mkMesh(gCyl(0.236, 0.244, 0.04, 6), secCol, 0, 1.282, -0.01, bd, 0, CLOTH_OPTS);
        hBand.rotation.y = Math.PI / 6;
        for (const s of [-1, 1]) {
          mkMesh(gOcta(0.03, 0), 0x62f0a0, s * 0.188, 1.318, 0.088, bd, 0x188848, { tex: 'none' });
        }
        mkMesh(gOcta(0.034, 0), 0xff8ad4, 0, 1.288, 0.228, bd, 0xd04098, { tex: 'none' });
        const ribbon = mkMesh(gTaperedBox(0.036, 0.014, 0.056, 0.012, 0.21), secCol, -0.072, 1.175, -0.234, bd, 0, CLOTH_OPTS);
        ribbon.rotation.x = 0.22;
        ribbon.rotation.z = -0.14;
      } else if (ln === 2) {
        const hBand = mkMesh(gCyl(0.238, 0.246, 0.042, 6), secCol, 0, 1.278, -0.01, bd, 0x181040, CLOTH_OPTS);
        hBand.rotation.y = Math.PI / 6;
        mkMesh(gOcta(0.036, 0), 0x68ebff, 0, 1.292, 0.232, bd, 0x18a8ee, { tex: 'none', roughness: 0.15 });
        for (const s of [-1, 1]) {
          const horn = mkMesh(gCone(0.02, 0.085, 4), 0x72e0ff, s * 0.165, 1.354, 0.09, bd, 0x1888c0, METAL_STEEL);
          horn.rotation.z = -s * 0.35;
        }
      } else {
        // Sleek martial brow circlet / forehead guard leaving male hair styled & expressive
        const hBand = mkMesh(gCyl(0.23, 0.238, 0.042, 6), hTrim, 0, 1.278, -0.01, bd, 0, CLOTH_OPTS);
        hBand.rotation.y = Math.PI / 6;
        mkMesh(gTaperedBox(0.11, 0.016, 0.082, 0.014, 0.042), hPrimary, 0, 1.286, 0.208, bd, 0, CLOTH_OPTS);
        mkMesh(gOcta(0.032, 0), helmGem, 0, 1.286, 0.224, bd, dimColor(helmGem), { tex: 'none', roughness: 0.18 });
        for (const s of [-1, 1]) {
          mkMesh(gTaperedBox(0.022, 0.014, 0.032, 0.016, 0.078), hTrim, s * 0.228, 1.298, 0.01, bd, 0, CLOTH_OPTS).rotation.z = -s * 0.28;
        }
        const tail = mkMesh(gTaperedBox(0.034, 0.014, 0.052, 0.012, 0.2), hTrim, -0.07, 1.175, -0.228, bd, 0, CLOTH_OPTS);
        tail.rotation.x = 0.22;
        tail.rotation.z = -0.14;
      }
    } else {
      const isSoftCrown = ln === 2 || ln === 3;
      if (!isSoftCrown) {
        mkMesh(
          gLowPolyHead(0.468, 0.185, 0.454, 0.92),
          hPrimary,
          0,
          1.342,
          -0.016,
          bd,
          helmRar >= 2 ? dimColor(hPrimary) : 0,
          helmRar >= 2 ? METAL_STEEL : CLOTH_OPTS
        );
      }
      const hBand = mkMesh(gCyl(0.236, 0.244, 0.048, 6), hTrim, 0, 1.276, -0.01, bd, helmPal.trimEm, helmOpts);
      hBand.rotation.y = Math.PI / 6;
      mkMesh(gCyl(0.078, 0.098, 0.102, 6), ln === 3 ? secCol : hTrim, 0, 1.44, -0.024, bd, helmPal.trimEm, helmOpts);
      mkMesh(gOcta(0.038, 0), helmGem, 0, 1.28, 0.226, bd, dimColor(helmGem), { tex: 'none', roughness: 0.16 });
      for (const s of [-1, 1]) {
        const wing = mkMesh(
          gTaperedBox(0.036, 0.016, 0.066, 0.02, helmRar >= 2 ? 0.185 : 0.135),
          ln === 3 ? secCol : hTrim,
          s * 0.244,
          1.358,
          -0.018,
          bd,
          ln === 3 ? 0 : helmPal.trimEm,
          ln === 3 ? CLOTH_OPTS : helmOpts
        );
        wing.rotation.z = -s * 0.36;
        wing.rotation.y = s * 0.24;
      }
      if (helmRar >= 3) {
        mkMesh(gCyl(0.011, 0.011, 0.34, 4), 0xffd23a, 0, 1.466, -0.024, bd, 0x664400, METAL_GOLD).rotation.z = Math.PI / 2;
      }
    }
  }

  // Lineage Spirit Weapon seated cleanly inside hand palm (plus mirrored offhand for twin gauntlets)
  const sw = new THREE.Group();
  sw.position.set(0, -0.348, 0.02);
  h.arm[1].add(sw);
  h.sw = sw;
  const builtStyleKey = buildLineageWeapon(h, sw, wc, false);
  if (DUAL_HAND_WEAPON_STYLES.has(builtStyleKey) && h.arm[0]) {
    const swL = new THREE.Group();
    swL.position.set(0, -0.348, 0.02);
    h.arm[0].add(swL);
    h.swL = swL;
    buildLineageWeapon(h, swL, wc, true);
  } else {
    h.swL = undefined;
  }

  // Ground aura rings removed per user preference
  h.ring = null;

  if (t === 4) {
    const ascHaloCol = activeCharSkin?.haloCol != null ? activeCharSkin.haloCol : 0xffee88;
    const ascGemCol = activeCharSkin ? theme.gem : 0x80f0ff;
    for (const s of [-1, 1]) {
      for (let k = 0; k < 4; k++) {
        const w = mkMesh(
          gTaperedBox(0.92 - k * 0.14, 0.03, 0.76 - k * 0.12, 0.02, 0.14 - k * 0.015),
          k === 0 ? 0xffea88 : 0xffd23a,
          s * (0.54 - k * 0.08),
          1.12 - k * 0.13,
          -0.23 - k * 0.02,
          bd,
          0xaa7810,
          { roughness: 0.24, tex: 'none' }
        );
        w.rotation.z = s * (0.64 - k * 0.16);
        w.rotation.y = s * 0.36;
      }
      mkMesh(gOcta(0.055, 0), ascGemCol, s * 0.98, 1.28, -0.26, bd, dimColor(ascGemCol), { tex: 'none' });
    }
    const halo = mkMesh(gTorus(0.28, 0.028, 4, 6), ascHaloCol, 0, 1.615, -0.1, bd, dimColor(ascHaloCol), { tex: 'none' });
    halo.rotation.x = Math.PI * 0.12;
  } else if (skinRar >= 2 || activeCharSkin?.haloCol != null) {
    const hCol = activeCharSkin?.haloCol ?? theme.trim;
    const halo = mkMesh(gTorus(skinRar >= 3 ? 0.26 : 0.22, 0.02, 4, 6), hCol, 0, 1.5, -0.16, bd, dimColor(hCol), { tex: 'none', roughness: 0.2 });
    halo.rotation.x = Math.PI * 0.08;
    for (const s of [-1, 1]) {
      mkMesh(gOcta(0.04, 0), theme.gem, s * 0.34, 1.36, -0.16, bd, dimColor(theme.gem), { tex: 'none' });
    }
    if (skinRar >= 3) {
      // Cardinal diamond nodes on the octagonal Immortal halo + two-tier crystalline blocky wings
      for (let k = 0; k < 4; k++) {
        const ang = (k * Math.PI) / 2;
        mkMesh(gOcta(0.032, 0), theme.gem, Math.cos(ang) * 0.26, 1.5 + Math.sin(ang) * 0.26, -0.16, bd, dimColor(theme.gem), { tex: 'none' });
      }
      for (const s of [-1, 1]) {
        const wing = mkMesh(
          gTaperedBox(0.52, 0.022, 0.42, 0.016, 0.095),
          hCol,
          s * 0.38,
          1.08,
          -0.22,
          bd,
          dimColor(hCol),
          { roughness: 0.22, tex: 'none' }
        );
        wing.rotation.z = s * 0.48;
        wing.rotation.y = s * 0.28;
        const wingLow = mkMesh(
          gTaperedBox(0.36, 0.02, 0.28, 0.014, 0.075),
          theme.gem,
          s * 0.3,
          0.9,
          -0.23,
          bd,
          dimColor(theme.gem),
          { roughness: 0.2, tex: 'none' }
        );
        wingLow.rotation.z = s * 0.28;
        wingLow.rotation.y = s * 0.24;
      }
    }
  }

  // Grounded soft contact shadow (disciple HP bars are rendered cleanly in the overhead HUD layer)
  h.bar = undefined;
  h.grp.traverse((o) => {
    if ((o as THREE.Mesh).isMesh) {
      const m = o as THREE.Mesh;
      const mat = m.material as THREE.MeshStandardMaterial | undefined;
      m.receiveShadow = false;
      m.castShadow = Boolean(mat && !mat.transparent && !mat.polygonOffset && !m.userData?.noHit);
    }
  });
  // Batch rigid sub-parts of torso/head, limbs, cape, and weapon into ~1-2 draw calls per joint
  if (h.body) {
    batchStaticMeshes(h.body, {
      skip: [...h.leg, ...h.arm, h.cp, h.sw, h.swL, h.tl, h.ring, h.carryGrp],
    });
  }
  for (let i = 0; i < h.leg.length; i++) batchStaticMeshes(h.leg[i]);
  for (let i = 0; i < h.arm.length; i++) {
    batchStaticMeshes(h.arm[i], {
      skip: [h.forearm?.[i], h.sw, h.swL, h.tl],
    });
  }
  if (h.forearm) {
    for (let i = 0; i < h.forearm.length; i++) {
      batchStaticMeshes(h.forearm[i], { skip: [h.sw, h.swL, h.tl] });
    }
  }
  if (h.cp) batchStaticMeshes(h.cp);
  if (h.sw) batchStaticMeshes(h.sw);
  if (h.swL) batchStaticMeshes(h.swL);

  h.blob = createBlobShadow(1.0);
  h.blob.scale.set(buildScale, 1, buildScale);
  h.grp.add(h.blob);
}

export function setVillagerBackpack(u: Record<string, any> | undefined, specialty: WorkerSpecialtyId = 'novice'): void {
  if (!u || !u.packs) return;
  const packs = u.packs as Record<string, THREE.Group>;
  const target = packs[specialty] ? specialty : 'novice';
  for (const key of Object.keys(packs)) {
    packs[key].visible = key === target;
  }
}

export function buildVillagerMesh(
  wk: number,
  existingCount: number,
  specialty: WorkerSpecialtyId = 'novice',
  profile?: VillagerProfile
) {
  const g = new THREE.Group();
  const skinPalette = SKIN_TONE_PALETTE;
  const wkMalePalette = [0x4c8a48, 0x3a648a, 0xb5651d, 0x6a5482, 0x8a5236, 0x3c7a6e];
  const wkFemalePalette = [0x9e4b45, 0x4b7a78, 0xc47e3c, 0x76588c, 0x5c8552, 0xb25874];
  const nonWkPalette = [0x8a3a2a, 0x5a7a4a, 0x3a5a7a, 0xb07a3a, 0x7a5a8a, 0xa8823f];
  const pantsPalette = [0x4c4034, 0x3a3a4a, 0x6b5a3a, 0x4a3a2a, 0x2f3a2f];
  const elderHairPalette = [0xe8e5dc, 0xd4d1c6, 0xbab7ac];
  const youngHairPalette = [0x24170e, 0x3b2616, 0x1a1715, 0x4e321c];
  const hatAccentPalette = [0xb03a2a, 0x3a6a8a, 0xd9a020, 0x7a5a8a, 0x5a7a4a];

  const female = profile ? profile.gender === 'f' : Math.random() < 0.42;
  const old = profile ? profile.age === 'elder' : Math.random() < 0.25;
  const kid = profile ? profile.age === 'youth' : !old && Math.random() < 0.16;
  const skirt = profile ? profile.hasSkirt : female;

  const vSkinIdx = profile ? Math.abs(profile.skinIdx | 0) % skinPalette.length : (Math.random() * skinPalette.length) | 0;
  const sk = skinPalette[vSkinIdx];
  const vNoseCol = SKIN_NOSE_PALETTE[vSkinIdx];
  const vBlushCol = SKIN_BLUSH_PALETTE[vSkinIdx];
  const vBody = resolveVillagerBodyMetrics(profile, existingCount);
  const vIrisCol = EYE_COLOR_PALETTE[Math.abs(vBody.eyeColorIdx | 0) % EYE_COLOR_PALETTE.length];
  const wkPalette = female ? wkFemalePalette : wkMalePalette;
  const c = wk
    ? wkPalette[(profile ? profile.clothIdx : existingCount) % wkPalette.length]
    : nonWkPalette[(profile ? profile.clothIdx : existingCount) % nonWkPalette.length];
  const pa = profile ? pantsPalette[profile.pantsIdx % pantsPalette.length] : pick(pantsPalette);
  const hairPool = old ? elderHairPalette : youngHairPalette;
  const hc = profile ? hairPool[profile.hairColorIdx % hairPool.length] : pick(hairPool);
  const hatAccent = profile ? hatAccentPalette[profile.hatColorIdx % hatAccentPalette.length] : pick(hatAccentPalette);
  const showApron = profile ? profile.hasApron : Math.random() < 0.42;
  const showBeard = profile ? profile.hasBeard && !female && !kid : !female && !kid && Math.random() < (old ? 0.65 : 0.25);

  const u: {
    leg: THREE.Group[];
    arm: THREE.Group[];
    forearm?: THREE.Group[];
    cl: number;
    b: THREE.Group;
    hm: THREE.Group;
    tWrap?: THREE.Group;
    blob?: THREE.Mesh;
    baseScale?: number;
    baseBodyRx?: number;
    tools?: Record<string, THREE.Group>;
    packs?: Record<WorkerSpecialtyId, THREE.Group>;
    backStrap?: THREE.Group;
    backTools?: Record<string, THREE.Group>;
  } = { leg: [], arm: [], cl: c, b: new THREE.Group(), hm: new THREE.Group() };
  u.b = grp(g);
  u.b.scale.set(vBody.buildScale, vBody.heightScale, vBody.buildScale);

  for (const k of [-1, 1]) {
    if (female) {
      const l = grp(u.b, k * 0.068, 0.229, 0);
      const vShortsCol = 0x1a1624;
      const vSockCol = 0x201c2a;
      mkMesh(gOcta(0.044, 0), vShortsCol, 0, 0, 0, l, 0, CLOTH_OPTS);
      mkMesh(gTaperedBox(0.09, 0.09, 0.086, 0.086, 0.048), vShortsCol, 0, -0.02, 0, l, 0, CLOTH_OPTS);
      mkMesh(gTaperedBox(0.082, 0.082, 0.07, 0.07, 0.082), sk, 0, -0.08, 0, l, 0, SKIN_OPTS);
      mkMesh(gTaperedBox(0.072, 0.072, 0.064, 0.064, 0.08), vSockCol, 0, -0.15, 0, l, 0, CLOTH_OPTS);
      mkMesh(
        gTaperedBox(0.072, 0.09, 0.086, 0.122, 0.052, 0, 0.012),
        pick([0x3a2a1a, 0x4a2f1a, 0x5a3a1a]),
        0,
        -0.2,
        0.016,
        l,
        0,
        CLOTH_OPTS
      );
      u.leg.push(l);

      const r = grp(u.b, k * 0.152, 0.442, 0);
      mkMesh(gTaperedBox(0.082, 0.082, 0.076, 0.076, 0.036), c, 0, -0.008, 0, r, 0, CLOTH_OPTS);
      mkMesh(gTaperedBox(0.072, 0.072, 0.064, 0.064, 0.086), sk, 0, -0.068, 0, r, 0, SKIN_OPTS);
      mkMesh(gTaperedBox(0.068, 0.068, 0.066, 0.066, 0.086), hatAccent, 0, -0.15, 0, r, 0, CLOTH_OPTS);
      mkMesh(gTaperedBox(0.06, 0.054, 0.05, 0.044, 0.062), sk, 0, -0.214, 0, r, 0, SKIN_OPTS);
      u.arm.push(r);
    } else {
      const l = grp(u.b, k * 0.072, 0.229, 0);
      const vMaleSockCol = 0x24212e;
      mkMesh(gOcta(0.048, 0), pa, 0, 0, 0, l, 0, CLOTH_OPTS);
      mkMesh(gTaperedBox(0.096, 0.096, 0.092, 0.092, 0.056), pa, 0, -0.024, 0, l, 0, CLOTH_OPTS);
      mkMesh(gTaperedBox(0.086, 0.086, 0.074, 0.074, 0.082), sk, 0, -0.084, 0, l, 0, SKIN_OPTS);
      mkMesh(gTaperedBox(0.076, 0.076, 0.07, 0.07, 0.076), vMaleSockCol, 0, -0.152, 0, l, 0, CLOTH_OPTS);
      mkMesh(
        gTaperedBox(0.078, 0.098, 0.094, 0.132, 0.054, 0, 0.015),
        pick([0x3a2a1a, 0x4a2f1a, 0x5a3a1a]),
        0,
        -0.2,
        0.016,
        l,
        0,
        CLOTH_OPTS
      );
      u.leg.push(l);

      const r = grp(u.b, k * 0.158, 0.442, 0);
      mkMesh(gTaperedBox(0.09, 0.09, 0.082, 0.082, 0.054), c, 0, 0, 0, r, 0, CLOTH_OPTS);
      mkMesh(gTaperedBox(0.082, 0.082, 0.086, 0.086, 0.196), c, 0, -0.098, 0, r, 0, CLOTH_OPTS);
      mkMesh(gTaperedBox(0.088, 0.088, 0.092, 0.092, 0.03), 0xe8dcc0, 0, -0.18, 0, r, 0, CLOTH_OPTS);
      mkMesh(gTaperedBox(0.062, 0.056, 0.052, 0.046, 0.064), sk, 0, -0.214, 0, r, 0, SKIN_OPTS);
      u.arm.push(r);
    }
  }

  // Sculpted hexagonal neck + villager tunic + shoulder yoke + open collarbone for females + belt pouch
  const vNeck = mkMesh(gCyl(0.042, 0.054, 0.105, 6), sk, 0, 0.512, 0.004, u.b, 0, SKIN_OPTS);
  vNeck.rotation.y = Math.PI / 6;
  if (female) {
    const vBustScale = Math.max(0.72, Math.min(1.44, profile?.bustScale ?? vBody.bustScale ?? 1));
    mkMesh(gTaperedBox(0.275, 0.195, 0.215, 0.155, 0.176), c, 0, 0.393, 0, u.b, 0, CLOTH_OPTS);
    mkMesh(gTaperedBox(0.175, 0.13, 0.265, 0.19, 0.026), c, 0, 0.486, 0, u.b, 0, CLOTH_OPTS);
    mkMesh(gTaperedBox(0.215, 0.155, 0.275, 0.185, 0.106), c, 0, 0.252, 0, u.b, 0, CLOTH_OPTS);
    // Female villager randomized sculpted bust mounds
    const vCupR = 0.029 + vBustScale * 0.016;
    const vCupDepth = 0.024 + vBustScale * 0.042;
    const vCupX = 0.044 + (vBustScale - 1) * 0.005;
    const vCupY = 0.415 - Math.max(0, vBustScale - 1) * 0.008;
    const vCupZ = 0.056 + vBustScale * 0.024;
    for (const s of [-1, 1]) {
      const vBust = mkMesh(gCyl(vCupR * 0.56, vCupR, vCupDepth, 6), c, s * vCupX, vCupY, vCupZ, u.b, 0, CLOTH_OPTS);
      vBust.rotation.x = Math.PI / 2 + 0.12;
      vBust.scale.set(1.06, 1, 0.92);
    }
    mkMesh(gTaperedBox(0.13, 0.11, 0.078, 0.095, 0.095, 0.012, 0), sk, 0, 0.448, 0.042, u.b, 0, SKIN_OPTS);
    mkMesh(gTaperedBox(0.23, 0.165, 0.255, 0.178, 0.04), 0x8a4536, 0, 0.245, 0, u.b, 0, CLOTH_OPTS);
    mkMesh(gTaperedBox(0.048, 0.036, 0.058, 0.042, 0.062), 0x8a5e34, -0.115, 0.215, 0.088, u.b, 0, CLOTH_OPTS);
  } else {
    mkMesh(gTaperedBox(0.292, 0.205, 0.226, 0.158, 0.176), c, 0, 0.393, 0, u.b, 0, CLOTH_OPTS);
    mkMesh(gTaperedBox(0.185, 0.135, 0.28, 0.195, 0.026), c, 0, 0.486, 0, u.b, 0, CLOTH_OPTS);
    mkMesh(gTaperedBox(0.228, 0.16, 0.278, 0.19, 0.106), c, 0, 0.252, 0, u.b, 0, CLOTH_OPTS);
    mkMesh(gTaperedBox(0.13, 0.14, 0.082, 0.125, 0.146, 0.012, 0), 0xf0e4ca, 0, 0.422, 0.022, u.b, 0, CLOTH_OPTS);
    mkMesh(gTaperedBox(0.242, 0.172, 0.268, 0.188, 0.042), 0x4a2f1a, 0, 0.245, 0, u.b, 0, CLOTH_OPTS);
    mkMesh(gTaperedBox(0.048, 0.036, 0.058, 0.042, 0.064), 0x8a5e34, -0.122, 0.215, 0.09, u.b, 0, CLOTH_OPTS);
  }
  if (skirt) {
    const vSkirt = mkMesh(
      gCyl(female ? 0.136 : 0.142, female ? 0.138 : 0.156, 0.088, 6),
      female ? hatAccent : 0x5a4a6a,
      0,
      0.216,
      0,
      u.b,
      0,
      CLOTH_OPTS
    );
    vSkirt.rotation.y = Math.PI / 6;
    if (female) {
      vSkirt.scale.set(1.02, 1, 0.76);
    }
  }
  if (showApron) {
    const apron = mkMesh(
      gTaperedBox(female ? 0.115 : 0.136, 0.014, female ? 0.125 : 0.146, 0.014, 0.088),
      0xe8dcc0,
      0,
      0.22,
      female ? 0.102 : 0.108,
      u.b,
      0,
      CLOTH_OPTS
    );
    apron.rotation.x = -0.02;
  }

  // Sculpted 6-sided chiseled low-poly head with plump cute chubby cheeks
  mkMesh(gLowPolyHead(0.246, 0.225, 0.236, 0.68), sk, 0, 0.635, 0, u.b, 0, SKIN_OPTS);
  const vZEye = 0.102;
  for (const s of [-1, 1]) {
    const ear = mkMesh(gOcta(0.03, 0), sk, s * 0.124, 0.63, -0.005, u.b, 0, SKIN_OPTS);
    ear.scale.set(0.5, 1.05, 0.55);

    const brow = mkMesh(
      gTaperedBox(0.036, 0.009, 0.028, 0.009, old ? 0.013 : 0.01),
      hc,
      s * 0.042,
      0.668,
      vZEye + 0.003,
      u.b,
      0,
      HAIR_OPTS
    );
    brow.rotation.z = s * (female ? 0.11 : 0.07);

    const sclera = mkMesh(gTaperedBox(0.034, 0.008, 0.028, 0.008, 0.03), 0xffffff, s * 0.042, 0.648, vZEye, u.b, 0, { tex: 'none' });
    sclera.rotation.x = -0.04;

    const iris = mkMesh(gTaperedBox(0.024, 0.009, 0.02, 0.009, 0.024), vIrisCol, s * 0.042, 0.646, vZEye + 0.002, u.b, 0, { tex: 'none' });
    iris.rotation.x = -0.04;

    mkMesh(gOcta(0.006, 0), 0xffffff, s * 0.046, 0.653, vZEye + 0.007, u.b, 0xffffff, { tex: 'none' });

    const blush = mkMesh(
      gTaperedBox(kid || female ? 0.034 : 0.026, 0.006, 0.026, 0.006, 0.016),
      vBlushCol,
      s * 0.058,
      0.612,
      vZEye - 0.004,
      u.b,
      0,
      SKIN_OPTS
    );
    blush.rotation.x = -0.04;
  }
  const vNose = mkMesh(gCone(0.013, 0.026, 3), vNoseCol, 0, 0.625, vZEye + 0.006, u.b, 0, SKIN_OPTS);
  vNose.rotation.x = Math.PI * 0.35;
  mkMesh(
    gTaperedBox(0.034, 0.009, 0.024, 0.009, 0.01),
    female ? 0xb44c44 : 0x7a3a2a,
    0,
    0.596,
    vZEye - 0.004,
    u.b,
    0,
    SKIN_OPTS
  );

  // Full sculpted 6-sided low-poly hair & hats sized for plump head
  const underCap = () => {
    mkMesh(gLowPolyHead(0.264, 0.145, 0.258, 0.94), hc, 0, 0.698, -0.012, u.b, 0, HAIR_OPTS);
    mkMesh(gTaperedBox(0.238, 0.085, 0.205, 0.06, 0.145), hc, 0, 0.635, -0.104, u.b, 0, HAIR_OPTS);
    for (const s of [-1, 1]) {
      mkMesh(gTaperedBox(0.028, 0.042, 0.018, 0.024, 0.095), hc, s * 0.118, 0.635, 0.028, u.b, 0, HAIR_OPTS);
    }
  };
  const cap = () => {
    underCap();
    const bang = mkMesh(gCone(0.028, 0.068, 4), hc, 0, 0.702, 0.112, u.b, 0, HAIR_OPTS);
    bang.rotation.x = Math.PI - 0.2;
    for (const s of [-1, 1]) {
      const sideBang = mkMesh(gTaperedBox(0.064, 0.034, 0.044, 0.024, 0.055), hc, s * 0.05, 0.708, 0.094, u.b, 0, HAIR_OPTS);
      sideBang.rotation.z = s * 0.22;
    }
  };
  const hs = profile
    ? profile.hairStyle
    : female
    ? pick([0, 1, 2, 3, 4, 5, 6])
    : old
    ? pick([0, 1, 5, 6])
    : kid
    ? pick([3, 5, 0, 1])
    : pick([0, 1, 3, 4, 5, 6]);
  if (female) {
    // 7 varied cute feminine hairstyles (no hat covering hair)
    cap();
    const fhs = ((hs % 7) + 7) % 7;
    if (fhs === 0) {
      // Long straight hair + flower pin
      mkMesh(gTaperedBox(0.23, 0.06, 0.26, 0.046, 0.24), hc, 0, 0.56, -0.118, u.b, 0, HAIR_OPTS);
      mkMesh(gOcta(0.02, 0), hatAccent, -0.105, 0.72, 0.068, u.b, 0, CLOTH_OPTS);
    } else if (fhs === 1) {
      // High playful ponytail
      mkMesh(gCyl(0.032, 0.042, 0.046, 6), hatAccent, -0.02, 0.76, -0.085, u.b, 0, CLOTH_OPTS).rotation.x = 0.55;
      mkMesh(gTaperedBox(0.072, 0.052, 0.042, 0.032, 0.24), hc, -0.07, 0.635, -0.135, u.b, 0, HAIR_OPTS).rotation.set(0.28, 0, -0.22);
    } else if (fhs === 2) {
      // Side bun + silk ribbon + long nape hair
      mkMesh(gTaperedBox(0.21, 0.055, 0.23, 0.042, 0.18), hc, 0, 0.59, -0.12, u.b, 0, HAIR_OPTS);
      mkMesh(gCyl(0.038, 0.05, 0.062, 6), hc, 0.1, 0.725, -0.055, u.b, 0, HAIR_OPTS).rotation.z = -0.45;
      mkMesh(gTaperedBox(0.022, 0.01, 0.03, 0.01, 0.12), hatAccent, 0.12, 0.65, -0.07, u.b, 0, CLOTH_OPTS);
    } else if (fhs === 3) {
      // Cute shoulder bob + side hairclip
      mkMesh(gTaperedBox(0.25, 0.072, 0.27, 0.062, 0.14), hc, 0, 0.61, -0.102, u.b, 0, HAIR_OPTS);
      for (const s of [-1, 1]) {
        mkMesh(gTaperedBox(0.048, 0.048, 0.058, 0.042, 0.12), hc, s * 0.116, 0.598, 0.005, u.b, 0, HAIR_OPTS);
      }
      mkMesh(gOcta(0.016, 0), hatAccent, -0.102, 0.71, 0.062, u.b, 0, CLOTH_OPTS);
    } else if (fhs === 4) {
      // Classic high bun + jade hairpin
      mkMesh(gCyl(0.044, 0.054, 0.086, 6), hc, 0, 0.78, -0.078, u.b, 0, HAIR_OPTS);
      mkMesh(gCyl(0.009, 0.009, 0.165, 4), 0x52d688, 0, 0.794, -0.078, u.b, 0, CLOTH_OPTS).rotation.x = Math.PI / 2;
    } else if (fhs === 5) {
      // Tied long hair + colorful headband
      mkMesh(gTaperedBox(0.22, 0.058, 0.25, 0.042, 0.185), hc, 0, 0.595, -0.128, u.b, 0, HAIR_OPTS);
      mkMesh(gCyl(0.136, 0.142, 0.028, 6), hatAccent, 0, 0.725, -0.005, u.b, 0, CLOTH_OPTS).rotation.y = Math.PI / 6;
    } else {
      // Twin cute tails / odango buns framing both sides
      for (const s of [-1, 1]) {
        mkMesh(gCyl(0.036, 0.046, 0.058, 6), hc, s * 0.108, 0.755, -0.03, u.b, 0, HAIR_OPTS);
        mkMesh(gTaperedBox(0.046, 0.044, 0.034, 0.03, 0.21), hc, s * 0.132, 0.625, -0.02, u.b, 0, HAIR_OPTS).rotation.z = -s * 0.12;
        mkMesh(gOcta(0.015, 0), hatAccent, s * 0.122, 0.758, -0.022, u.b, 0, CLOTH_OPTS);
      }
    }
  } else if (hs === 0) {
    // Traditional hexagonal woven straw hat over full hair
    underCap();
    mkMesh(gCyl(0.212, 0.228, 0.022, 6), 0xd9b860, 0, 0.722, 0, u.b, 0, CLOTH_OPTS).rotation.y = Math.PI / 6;
    mkMesh(gCyl(0.094, 0.124, 0.092, 6), 0xd9b860, 0, 0.772, 0, u.b, 0, CLOTH_OPTS).rotation.y = Math.PI / 6;
    mkMesh(gCyl(0.126, 0.13, 0.024, 6), hatAccent, 0, 0.745, 0, u.b, 0, CLOTH_OPTS).rotation.y = Math.PI / 6;
  } else if (hs === 1) {
    // Hexagonal bamboo farmer hat (งอบ) over full hair
    underCap();
    mkMesh(gCone(0.278, 0.145, 6), 0xd9c07a, 0, 0.788, 0, u.b, 0, CLOTH_OPTS).rotation.y = Math.PI / 6;
    mkMesh(gCone(0.1, 0.055, 6), 0xb89648, 0, 0.838, 0, u.b, 0, CLOTH_OPTS).rotation.y = Math.PI / 6;
    mkMesh(gCyl(0.005, 0.005, 0.12, 4), 0x5a3a1a, 0, 0.62, 0.095, u.b, 0, CLOTH_OPTS);
  } else if (hs === 2) {
    // Cloth headscarf over visible bangs, side locks & nape hair bun
    cap();
    mkMesh(gLowPolyHead(0.276, 0.152, 0.27, 0.94), hatAccent, 0, 0.708, -0.018, u.b, 0, CLOTH_OPTS);
    mkMesh(gTaperedBox(0.044, 0.025, 0.068, 0.032, 0.095), hatAccent, 0, 0.628, -0.135, u.b, 0, CLOTH_OPTS).rotation.x = 0.25;
  } else if (hs === 3) {
    // Youthful traditional Thai top-knot ('จุก') or lively hair tuft
    cap();
    if (kid) {
      mkMesh(gCyl(0.028, 0.036, 0.055, 6), hc, 0, 0.788, 0.012, u.b, 0, HAIR_OPTS);
      mkMesh(gCyl(0.038, 0.038, 0.018, 6), 0xd83c2e, 0, 0.768, 0.012, u.b, 0, CLOTH_OPTS);
      mkMesh(gCyl(0.032, 0.046, 0.052, 6), hc, 0, 0.822, 0.012, u.b, 0, HAIR_OPTS);
    } else {
      const tuft = mkMesh(gCone(0.044, 0.088, 4), hc, 0.045, 0.775, 0.06, u.b, 0, HAIR_OPTS);
      tuft.rotation.z = -0.32;
    }
  } else if (hs === 4) {
    // Classic hexagonal hair bun + hairpin
    cap();
    mkMesh(gCyl(0.044, 0.054, 0.086, 6), hc, 0, 0.78, -0.078, u.b, 0, HAIR_OPTS);
    mkMesh(gCyl(0.009, 0.009, 0.165, 4), 0xe8b848, 0, 0.794, -0.078, u.b, 0, METAL_GOLD).rotation.x = Math.PI / 2;
  } else if (hs === 5) {
    // Tied long hair + hexagonal cloth headband
    cap();
    mkMesh(gTaperedBox(0.22, 0.058, 0.25, 0.042, 0.185), hc, 0, 0.595, -0.128, u.b, 0, HAIR_OPTS);
    mkMesh(gCyl(0.136, 0.142, 0.028, 6), hatAccent, 0, 0.725, -0.005, u.b, 0, CLOTH_OPTS).rotation.y = Math.PI / 6;
  } else {
    // Full combed-back hair + faceted low nape bun & cheek locks
    cap();
    mkMesh(gCyl(0.042, 0.054, 0.068, 6), hc, 0, 0.665, -0.142, u.b, 0, HAIR_OPTS).rotation.x = Math.PI / 2;
    for (const s of [-1, 1]) {
      mkMesh(gTaperedBox(0.032, 0.15, 0.024, 0.12, 0.052), hc, s * 0.126, 0.642, -0.012, u.b, 0, HAIR_OPTS);
    }
  }

  if (showBeard) {
    const beard = mkMesh(gCone(0.046, old ? 0.115 : 0.078, 4), hc, 0, old ? 0.552 : 0.566, vZEye + 0.008, u.b, 0, HAIR_OPTS);
    beard.rotation.x = Math.PI - 0.1;
    if (old) {
      for (const s of [-1, 1]) {
        const stache = mkMesh(gCone(0.015, 0.045, 4), hc, s * 0.024, 0.602, vZEye + 0.012, u.b, 0, HAIR_OPTS);
        stache.rotation.z = s * 1.15;
        stache.rotation.x = 0.2;
      }
    }
  }
  if (old) u.b.rotation.x = 0.06;

  // Task-specific handheld tools mounted to right hand:
  // h = Builder Hammer, x = Woodcutter Axe, p = Miner Pickaxe, k = Harvest Sickle, w = Farming Hoe
  const tWrap = (u.tWrap = grp(u.arm[1], 0, -0.2, 0));
  const tools: Record<string, THREE.Group> = {};

  // 'h' Builder Hammer / Mallet
  const hTool = (tools.h = u.hm = grp(tWrap, 0, 0, 0));
  mkMesh(gBox(0.04, 0.04, 0.3), 0x7a4a22, 0, 0, 0.12, hTool, 0, { tex: 'none' });
  mkMesh(gBox(0.11, 0.16, 0.095), 0x8899aa, 0, 0, 0.25, hTool, 0, METAL_STEEL);
  mkMesh(gBox(0.12, 0.04, 0.105), 0x444b54, 0, 0, 0.25, hTool, 0, METAL_STEEL);

  // 'x' Woodcutter Axe (blade faces -Y so it strikes forward into trees on downward chop)
  const xTool = (tools.x = grp(tWrap, 0, 0, 0));
  mkMesh(gBox(0.038, 0.038, 0.34), 0x7a4a22, 0, 0, 0.14, xTool, 0, { tex: 'none' });
  mkMesh(gBox(0.045, 0.08, 0.072), 0x4c545e, 0, -0.025, 0.27, xTool, 0, METAL_STEEL);
  mkMesh(gBox(0.024, 0.13, 0.115), 0xc5cfd9, 0, -0.075, 0.29, xTool, 0, METAL_STEEL);
  mkMesh(gBox(0.014, 0.03, 0.125), 0xe8eff5, 0, -0.135, 0.295, xTool, 0, METAL_STEEL);
  xTool.visible = false;

  // 'p' Miner Pickaxe
  const pTool = (tools.p = grp(tWrap, 0, 0, 0));
  mkMesh(gBox(0.038, 0.038, 0.34), 0x7a4a22, 0, 0, 0.14, pTool, 0, { tex: 'none' });
  mkMesh(gBox(0.05, 0.06, 0.06), 0x4c545e, 0, 0, 0.29, pTool, 0, METAL_STEEL);
  const pLeft = mkMesh(gBox(0.03, 0.17, 0.042), 0x9aa6b2, 0, 0.09, 0.28, pTool, 0, METAL_STEEL);
  pLeft.rotation.x = 0.28;
  const pRight = mkMesh(gBox(0.03, 0.17, 0.042), 0x9aa6b2, 0, -0.09, 0.28, pTool, 0, METAL_STEEL);
  pRight.rotation.x = -0.28;
  pTool.visible = false;

  // 'k' Harvesting Sickle (crescent steel hook blade with extended two-hand grip)
  const kTool = (tools.k = grp(tWrap, 0, 0, 0));
  mkMesh(gCyl(0.02, 0.022, 0.22, 6), 0x8a582b, 0, 0, 0.09, kTool, 0, { tex: 'none' }).rotation.x = Math.PI / 2;
  mkMesh(gBox(0.026, 0.036, 0.045), 0x4e555e, 0, 0, 0.2, kTool, 0, METAL_STEEL);
  const kBlade1 = mkMesh(gBox(0.018, 0.14, 0.04), 0xd4dde6, 0, 0.06, 0.23, kTool, 0, METAL_STEEL);
  kBlade1.rotation.x = -0.45;
  const kBlade2 = mkMesh(gBox(0.016, 0.13, 0.035), 0xd4dde6, 0, 0.13, 0.18, kTool, 0, METAL_STEEL);
  kBlade2.rotation.x = -1.25;
  const kTip = mkMesh(gBox(0.014, 0.09, 0.025), 0xd4dde6, 0, 0.14, 0.1, kTool, 0, METAL_STEEL);
  kTip.rotation.x = -2.0;
  kTool.visible = false;

  // 'w' Farming Hoe (long wood shaft + angled flat hoe blade)
  const wTool = (tools.w = grp(tWrap, 0, 0, 0));
  mkMesh(gCyl(0.018, 0.018, 0.42, 6), 0x845328, 0, 0, 0.18, wTool, 0, { tex: 'none' }).rotation.x = Math.PI / 2;
  mkMesh(gBox(0.046, 0.05, 0.046), 0x4c545e, 0, 0, 0.37, wTool, 0, METAL_STEEL);
  const wBlade = mkMesh(gBox(0.11, 0.13, 0.02), 0x9aa4ae, 0, -0.06, 0.38, wTool, 0, METAL_STEEL);
  wBlade.rotation.x = 0.25;
  wTool.visible = false;

  // 's' Shovel / Spade for digging dirt
  const sTool = (tools.s = grp(tWrap, 0, 0, 0));
  mkMesh(gCyl(0.018, 0.018, 0.34, 6), 0x7a4a22, 0, 0, 0.14, sTool, 0, { tex: 'none' }).rotation.x = Math.PI / 2;
  mkMesh(gBox(0.042, 0.042, 0.046), 0x4c545e, 0, 0, 0.3, sTool, 0, METAL_STEEL);
  mkMesh(gBox(0.11, 0.018, 0.13), 0xb8c4d0, 0, -0.01, 0.38, sTool, 0, METAL_STEEL).rotation.x = 0.14;
  sTool.visible = false;

  // 'u' Wooden Water Bucket / Dipper for fetching water (long two-hand dipper shaft)
  const uTool = (tools.u = grp(tWrap, 0, 0, 0));
  mkMesh(gCyl(0.016, 0.016, 0.26, 5), 0x7a4a22, 0, 0, 0.11, uTool, 0, { tex: 'none' }).rotation.x = Math.PI / 2;
  mkMesh(gCyl(0.078, 0.062, 0.11, 7), 0x9c6b38, 0, -0.045, 0.24, uTool, 0, { tex: 'none' });
  mkMesh(gCyl(0.082, 0.082, 0.016, 7), 0x4b535c, 0, -0.022, 0.24, uTool, 0, METAL_STEEL);
  mkMesh(gCyl(0.068, 0.068, 0.014, 7), 0x48d2ff, 0, 0.014, 0.24, uTool, 0x1896c8, { tex: 'none' });
  uTool.visible = false;

  hTool.visible = false;
  u.tools = tools;

  // Proficiency-based 3D tool backpacks on Sect Island villagers (wk === 1)
  // Built as switchable variants in u.packs so backpack swaps seamlessly as villagers develop specialties
  if (wk) {
    const packRoot = grp(u.b, 0, 0.34, female ? -0.14 : -0.146);
    // Shared shoulder straps wrapping around torso shoulders
    for (const s of [-1, 1]) {
      const strap = mkMesh(gBox(0.022, 0.185, 0.165), 0x4a2a14, s * 0.078, 0.075, 0.076, packRoot, 0, CLOTH_OPTS);
      strap.rotation.x = 0.08;
    }

    const packs = {} as Record<WorkerSpecialtyId, THREE.Group>;

    // 1) 'novice' (🎒 มือใหม่สารพัดงาน): Compact tan canvas & leather traveler satchel with rolled blanket
    const novicePack = (packs.novice = grp(packRoot, 0, 0, 0));
    mkMesh(gTaperedBox(0.165, 0.155, 0.088, 0.08, 0.175), 0xb89660, 0, -0.005, 0, novicePack, 0, CLOTH_OPTS);
    mkMesh(gTaperedBox(0.172, 0.165, 0.094, 0.086, 0.052), 0x6b4222, 0, 0.062, -0.002, novicePack, 0, CLOTH_OPTS);
    mkMesh(gBox(0.032, 0.03, 0.018), 0xe8b848, 0, 0.042, -0.049, novicePack, 0x5c3e08, METAL_GOLD);
    const bedroll = mkMesh(gCyl(0.03, 0.03, 0.185, 7), 0x6c8054, 0, 0.11, 0.004, novicePack, 0, CLOTH_OPTS);
    bedroll.rotation.z = Math.PI / 2;
    for (const bs of [-0.05, 0.05]) {
      const tie = mkMesh(gCyl(0.033, 0.033, 0.016, 7), 0x4a2a14, bs, 0.11, 0.004, novicePack, 0, CLOTH_OPTS);
      tie.rotation.z = Math.PI / 2;
    }

    // 2) 'farm' (🌾 ชำนาญเพาะปลูก & สมุนไพร): Woven bamboo herb & seed basket with sprouting spirit herbs & jade gourd
    const farmPack = (packs.farm = grp(packRoot, 0, 0, 0));
    mkMesh(gCyl(0.105, 0.078, 0.215, 7), 0xd8b468, 0, 0, 0, farmPack, 0, CLOTH_OPTS);
    mkMesh(gCyl(0.112, 0.106, 0.028, 7), 0xa87c38, 0, 0.098, 0, farmPack, 0, CLOTH_OPTS);
    mkMesh(gCyl(0.094, 0.094, 0.018, 7), 0x3b6e32, 0, 0.108, 0, farmPack, 0, CLOTH_OPTS);
    const herb1 = mkMesh(gCone(0.028, 0.098, 4), 0x5ed458, -0.028, 0.155, 0.01, farmPack, 0x164a14, CLOTH_OPTS);
    herb1.rotation.z = 0.28;
    const herb2 = mkMesh(gCone(0.024, 0.088, 4), 0x8ef078, 0.032, 0.15, -0.01, farmPack, 0x205c18, CLOTH_OPTS);
    herb2.rotation.z = -0.32;
    const herb3 = mkMesh(gCone(0.02, 0.075, 4), 0xa4ff88, 0.0, 0.165, -0.025, farmPack, 0x1c5a18, CLOTH_OPTS);
    herb3.rotation.x = -0.22;
    mkMesh(gGourd(0.28), 0x3ec87a, 0.102, -0.045, 0.006, farmPack, 0x115230, { tex: 'none', roughness: 0.28 });
    mkMesh(gDodeca(0.036, 0), 0xc99c58, -0.098, -0.03, 0.005, farmPack, 0, CLOTH_OPTS);

    // 3) 'build' (🔨 ชำนาญก่อสร้าง): Stitched craftsman leather tool pack with blueprint scroll, chisel & brass square
    const buildPack = (packs.build = grp(packRoot, 0, 0, 0));
    mkMesh(gTaperedBox(0.205, 0.195, 0.096, 0.086, 0.21), 0x6b3c1c, 0, 0, 0, buildPack, 0, CLOTH_OPTS);
    mkMesh(gBox(0.214, 0.032, 0.104), 0x9c6b38, 0, 0.072, 0, buildPack, 0, CLOTH_OPTS);
    mkMesh(gBox(0.214, 0.028, 0.104), 0x9c6b38, 0, -0.068, 0, buildPack, 0, CLOTH_OPTS);
    mkMesh(gBox(0.038, 0.038, 0.02), 0xe8b848, 0, 0.072, -0.053, buildPack, 0x5c3e08, METAL_GOLD);
    const scroll = mkMesh(gCyl(0.026, 0.026, 0.24, 7), 0xf4e8cb, 0, 0.125, 0, buildPack, 0, CLOTH_OPTS);
    scroll.rotation.z = Math.PI / 2;
    const ribbon = mkMesh(gCyl(0.029, 0.029, 0.028, 7), 0xc83828, 0, 0.125, 0, buildPack, 0, CLOTH_OPTS);
    ribbon.rotation.z = Math.PI / 2;
    mkMesh(gBox(0.022, 0.095, 0.022), 0xb8c4d0, -0.058, 0.125, 0.02, buildPack, 0, METAL_STEEL);
    mkMesh(gBox(0.026, 0.085, 0.014), 0xe8b848, 0.058, 0.12, 0.02, buildPack, 0, METAL_GOLD);
    mkMesh(gBox(0.055, 0.018, 0.014), 0xe8b848, 0.072, 0.155, 0.02, buildPack, 0, METAL_GOLD);

    // 4) 'wood' (🪓 ชำนาญตัดไม้ทิพย์): Timber carrier frame strapped with 3 stacked spirit logs & iron splitting wedge
    const woodPack = (packs.wood = grp(packRoot, 0, 0, 0));
    mkMesh(gBox(0.165, 0.22, 0.028), 0x4e2e16, 0, 0.005, 0.028, woodPack, 0, CLOTH_OPTS);
    for (const s of [-1, 1]) {
      mkMesh(gBox(0.024, 0.25, 0.036), 0x5c371c, s * 0.068, 0.01, 0.022, woodPack, 0, CLOTH_OPTS);
    }
    const logOffsets: [number, number][] = [
      [-0.042, -0.032],
      [0.042, -0.032],
      [0, 0.038],
    ];
    for (const [ly, lz] of logOffsets) {
      const bark = mkMesh(gCyl(0.04, 0.042, 0.235, 6), 0x7a4c28, 0, ly, -0.02 + lz, woodPack, 0, CLOTH_OPTS);
      bark.rotation.z = Math.PI / 2;
      const core = mkMesh(gCyl(0.029, 0.029, 0.242, 6), 0xe6c38c, 0, ly, -0.02 + lz, woodPack, 0, CLOTH_OPTS);
      core.rotation.z = Math.PI / 2;
    }
    // Leather lashing bands + iron splitting wedge on side
    for (const s of [-0.055, 0.055]) {
      mkMesh(gBox(0.02, 0.175, 0.115), 0x3b2210, s, -0.01, -0.015, woodPack, 0, CLOTH_OPTS);
    }
    mkMesh(gCone(0.024, 0.08, 4), 0xb8c4d0, 0.105, 0.03, -0.01, woodPack, 0, METAL_STEEL).rotation.z = -0.18;

    // 5) 'mine' (⛏️ ชำนาญขุดหิน-ดินน้ำ): Heavy slate-navy expedition rucksack with rope coil & glowing spirit crystals
    const minePack = (packs.mine = grp(packRoot, 0, 0, 0));
    mkMesh(gTaperedBox(0.205, 0.195, 0.112, 0.102, 0.225), 0x385272, 0, 0.005, 0, minePack, 0, CLOTH_OPTS);
    mkMesh(gTaperedBox(0.212, 0.205, 0.118, 0.11, 0.065), 0x5a361a, 0, 0.095, -0.003, minePack, 0, CLOTH_OPTS);
    mkMesh(gBox(0.042, 0.038, 0.02), 0xe8b848, 0, 0.065, -0.062, minePack, 0x5c3e08, METAL_GOLD);
    mkMesh(gBox(0.044, 0.11, 0.07), 0x2c425e, -0.112, -0.02, 0.005, minePack, 0, CLOTH_OPTS);
    mkMesh(gBox(0.044, 0.11, 0.07), 0x2c425e, 0.112, -0.02, 0.005, minePack, 0, CLOTH_OPTS);
    const rope = mkMesh(gTorus(0.056, 0.015, 5, 10), 0xc8a464, 0, -0.128, -0.01, minePack, 0, CLOTH_OPTS);
    rope.rotation.x = Math.PI / 2 - 0.22;
    const crys1 = mkMesh(gOcta(0.032, 0), 0x5ee0ff, -0.035, 0.145, -0.005, minePack, 0x168bb0, { tex: 'none', roughness: 0.18 });
    crys1.rotation.z = 0.25;
    const crys2 = mkMesh(gOcta(0.025, 0), 0x9ef4ff, 0.035, 0.138, -0.01, minePack, 0x1aa4cc, { tex: 'none', roughness: 0.16 });
    crys2.rotation.z = -0.3;
    mkMesh(gOcta(0.022, 0), 0x5ee0ff, 0.115, 0.052, 0.005, minePack, 0x168bb0, { tex: 'none', roughness: 0.18 });

    u.packs = packs;
    setVillagerBackpack(u, specialty);
  }

  // Back-mounted tool harness & tools (slanted diagonally across the back when not in hand)
  const backMount = grp(u.b, 0, 0.36, wk ? -0.232 : -0.13);
  backMount.rotation.z = -0.52;
  const backStrap = grp(backMount, 0, 0, 0);
  mkMesh(gBox(0.036, 0.36, 0.022), 0x5a361a, 0, 0, 0.012, backStrap, 0, CLOTH_OPTS);
  mkMesh(gBox(0.068, 0.075, 0.036), 0x472812, 0, 0, 0.004, backStrap, 0, CLOTH_OPTS);
  backStrap.visible = false;
  u.backStrap = backStrap;

  const backTools: Record<string, THREE.Group> = {};

  // 'h' Builder Hammer on back
  const hBack = (backTools.h = grp(backMount, 0, 0, 0));
  mkMesh(gBox(0.038, 0.34, 0.038), 0x7a4a22, 0, -0.02, 0, hBack, 0, { tex: 'none' });
  mkMesh(gBox(0.16, 0.095, 0.095), 0x8899aa, 0, 0.15, -0.01, hBack, 0, METAL_STEEL);
  mkMesh(gBox(0.04, 0.105, 0.105), 0x444b54, 0, 0.15, -0.01, hBack, 0, METAL_STEEL);
  hBack.visible = false;

  // 'x' Woodcutter Axe on back (head clears neck/hat to +X outer shoulder)
  const xBack = (backTools.x = grp(backMount, 0, 0, 0));
  mkMesh(gBox(0.036, 0.38, 0.036), 0x7a4a22, 0, -0.01, 0, xBack, 0, { tex: 'none' });
  mkMesh(gBox(0.07, 0.072, 0.045), 0x4c545e, 0.02, 0.16, -0.005, xBack, 0, METAL_STEEL);
  mkMesh(gBox(0.125, 0.115, 0.024), 0xc5cfd9, 0.07, 0.175, -0.005, xBack, 0, METAL_STEEL);
  mkMesh(gBox(0.03, 0.125, 0.014), 0xe8eff5, 0.13, 0.178, -0.005, xBack, 0, METAL_STEEL);
  xBack.visible = false;

  // 'p' Miner Pickaxe on back
  const pBack = (backTools.p = grp(backMount, 0, 0, 0));
  mkMesh(gBox(0.036, 0.38, 0.036), 0x7a4a22, 0, -0.01, 0, pBack, 0, { tex: 'none' });
  mkMesh(gBox(0.055, 0.06, 0.055), 0x4c545e, 0, 0.17, -0.008, pBack, 0, METAL_STEEL);
  const pbLeft = mkMesh(gBox(0.16, 0.042, 0.03), 0x9aa6b2, 0.085, 0.16, -0.008, pBack, 0, METAL_STEEL);
  pbLeft.rotation.z = -0.25;
  const pbRight = mkMesh(gBox(0.16, 0.042, 0.03), 0x9aa6b2, -0.085, 0.16, -0.008, pBack, 0, METAL_STEEL);
  pbRight.rotation.z = 0.25;
  pBack.visible = false;

  // 'k' Harvest Sickle on back
  const kBack = (backTools.k = grp(backMount, 0, 0, 0));
  mkMesh(gCyl(0.02, 0.022, 0.22, 6), 0x8a582b, 0, -0.04, 0, kBack, 0, { tex: 'none' });
  mkMesh(gBox(0.036, 0.045, 0.028), 0x4e555e, 0, 0.08, 0, kBack, 0, METAL_STEEL);
  const kb1 = mkMesh(gBox(0.12, 0.038, 0.018), 0xd4dde6, 0.055, 0.12, 0, kBack, 0, METAL_STEEL);
  kb1.rotation.z = 0.42;
  const kb2 = mkMesh(gBox(0.11, 0.034, 0.016), 0xd4dde6, 0.11, 0.07, 0, kBack, 0, METAL_STEEL);
  kb2.rotation.z = 1.2;
  const kbTip = mkMesh(gBox(0.08, 0.024, 0.014), 0xd4dde6, 0.11, 0.0, 0, kBack, 0, METAL_STEEL);
  kbTip.rotation.z = 1.95;
  kBack.visible = false;

  // 'w' Farming Hoe on back
  const wBack = (backTools.w = grp(backMount, 0, 0, 0));
  mkMesh(gCyl(0.018, 0.018, 0.44, 6), 0x845328, 0, -0.01, 0, wBack, 0, { tex: 'none' });
  mkMesh(gBox(0.046, 0.046, 0.046), 0x4c545e, 0, 0.19, -0.005, wBack, 0, METAL_STEEL);
  const wbBlade = mkMesh(gBox(0.125, 0.02, 0.105), 0x9aa4ae, 0.055, 0.195, -0.02, wBack, 0, METAL_STEEL);
  wbBlade.rotation.z = -0.25;
  wBack.visible = false;

  // 's' Shovel on back
  const sBack = (backTools.s = grp(backMount, 0, 0, 0));
  mkMesh(gCyl(0.018, 0.018, 0.36, 6), 0x7a4a22, 0, -0.03, 0, sBack, 0, { tex: 'none' });
  mkMesh(gBox(0.042, 0.046, 0.042), 0x4c545e, 0, 0.14, -0.005, sBack, 0, METAL_STEEL);
  mkMesh(gBox(0.11, 0.13, 0.018), 0xb8c4d0, 0, 0.22, -0.006, sBack, 0, METAL_STEEL);
  sBack.visible = false;

  // 'u' Water Bucket on back
  const uBack = (backTools.u = grp(backMount, 0, 0, 0));
  mkMesh(gCyl(0.016, 0.016, 0.28, 5), 0x7a4a22, 0, -0.02, 0, uBack, 0, { tex: 'none' });
  mkMesh(gCyl(0.072, 0.058, 0.115, 7), 0x9c6b38, 0.04, 0.13, -0.03, uBack, 0, { tex: 'none' });
  mkMesh(gCyl(0.078, 0.078, 0.016, 7), 0x4b535c, 0.04, 0.15, -0.03, uBack, 0, METAL_STEEL);
  uBack.visible = false;

  u.backTools = backTools;

  g.traverse((o) => {
    if ((o as THREE.Mesh).isMesh) {
      const m = o as THREE.Mesh;
      const mat = m.material as THREE.MeshStandardMaterial | undefined;
      m.receiveShadow = false;
      m.castShadow = Boolean(mat && !mat.transparent && !mat.polygonOffset && !m.userData?.noHit);
    }
  });
  // Batch rigid villager torso/head, limbs, packs, and tools while keeping articulated joints & toggleable gear intact
  const vPackSkip: THREE.Object3D[] = u.packs ? Object.values(u.packs) : [];
  if (u.b) {
    batchStaticMeshes(u.b, {
      skip: [...(u.leg || []), ...(u.arm || []), u.backStrap, backMount, ...vPackSkip],
    });
  }
  if (u.leg) {
    for (let i = 0; i < u.leg.length; i++) batchStaticMeshes(u.leg[i]);
  }
  if (u.arm) {
    for (let i = 0; i < u.arm.length; i++) {
      batchStaticMeshes(u.arm[i], { skip: [u.forearm?.[i], u.tWrap] });
    }
  }
  if (u.forearm) {
    for (let i = 0; i < u.forearm.length; i++) {
      batchStaticMeshes(u.forearm[i], { skip: [u.tWrap] });
    }
  }
  for (const k of Object.keys(tools)) batchStaticMeshes(tools[k]);
  for (const k of Object.keys(backTools)) batchStaticMeshes(backTools[k]);
  for (let i = 0; i < vPackSkip.length; i++) batchStaticMeshes(vPackSkip[i]);

  const blob = createBlobShadow(0.52);
  blob.scale.set(vBody.buildScale, 1, vBody.buildScale);
  g.add(blob);
  const baseScale = kid ? 0.55 : old ? 0.665 : 0.69;
  u.blob = blob;
  u.baseScale = baseScale;
  u.baseBodyRx = old ? 0.06 : 0;

  g.scale.setScalar(baseScale);
  return { g, u, existingCount };
}

export function buildMerchantMesh(variantIdx = 0) {
  const merchantProfiles: VillagerProfile[] = [
    {
      gender: 'm',
      age: 'elder',
      prefix: 'ลุง',
      hairStyle: 1,
      hairColorIdx: 1,
      skinIdx: 1,
      clothIdx: 2,
      pantsIdx: 0,
      hatColorIdx: 2,
      hasApron: true,
      hasBeard: true,
      hasSkirt: false,
    },
    {
      gender: 'f',
      age: 'adult',
      prefix: 'ป้า',
      hairStyle: 2,
      hairColorIdx: 0,
      skinIdx: 0,
      clothIdx: 0,
      pantsIdx: 1,
      hatColorIdx: 0,
      hasApron: true,
      hasBeard: false,
      hasSkirt: true,
    },
    {
      gender: 'm',
      age: 'adult',
      prefix: 'นาย',
      hairStyle: 0,
      hairColorIdx: 2,
      skinIdx: 2,
      clothIdx: 1,
      pantsIdx: 2,
      hatColorIdx: 1,
      hasApron: false,
      hasBeard: true,
      hasSkirt: false,
    },
  ];
  const prof = merchantProfiles[Math.abs(variantIdx) % merchantProfiles.length];
  const res = buildVillagerMesh(0, variantIdx, 'novice', prof);
  const { g, u } = res;
  if (u.b) {
    // Merchant backpack frame with bundled goods, hanging lantern & pennant flag
    const pack = grp(u.b, 0, 0.36, -0.17);
    mkMesh(gBox(0.22, 0.28, 0.14), 0x7a4a22, 0, 0, 0, pack, 0, CLOTH_OPTS);
    mkMesh(gBox(0.24, 0.04, 0.16), 0x4a2d17, 0, 0.12, 0, pack, 0, CLOTH_OPTS);
    mkMesh(gCyl(0.055, 0.055, 0.24, 6), 0xd8a848, 0, 0.16, 0, pack, 0, CLOTH_OPTS).rotation.z = Math.PI / 2;
    mkMesh(gCyl(0.042, 0.042, 0.18, 6), 0x8a3a2a, -0.05, 0.21, -0.02, pack, 0, CLOTH_OPTS).rotation.z = Math.PI / 2;
    // Compact bamboo merchant banner pole + pennant
    mkMesh(gCyl(0.01, 0.012, 0.36, 5), 0x6b4426, 0.1, 0.16, -0.02, pack, 0, CLOTH_OPTS);
    mkMesh(gBox(0.12, 0.14, 0.014), 0xd8442c, 0.16, 0.28, -0.02, pack, 0x3b0c04, CLOTH_OPTS);
    mkMesh(gBox(0.05, 0.05, 0.02), 0xffd23a, 0.16, 0.28, -0.02, pack, 0x775500, METAL_GOLD);
    // Coin pouch on belt
    mkMesh(gOcta(0.048, 0), 0xffd23a, -0.15, 0.16, 0.09, u.b, 0x775500, METAL_GOLD);
  }
  const merchantScale = prof.age === 'elder' ? 0.64 : 0.66;
  g.scale.setScalar(merchantScale);
  u.baseScale = merchantScale;
  return res;
}

/**
 * High-detail faceted low-poly Zone-themed Boss models (4 unique bosses across the 4 demon zones).
 * NOTE: children[0] MUST remain the main body mesh with `unique: true` for sect.ts aura().
 */
export function buildBossMesh(zoneIdx: number, _zoneColor: number): THREE.Group {
  const b = new THREE.Group();
  const z = Math.min(3, zoneIdx);
  // Base visual scale; sect.ts animates scale from baseScale anchored at feet y = 0
  b.scale.setScalar(0.76 + z * 0.08);
  const bodyOpts = { ...CLOTH_OPTS, unique: true };

  if (z === 0) {
    // Cloud-Thunder Ape Sovereign (พญาวานรเมฆาอสุนี) — children[0] MUST remain main body mesh
    mkMesh(gDodeca(0.92, 0), 0xeef4fa, 0, 1.14, 0, b, 0x1a2c40, bodyOpts);
    mkMesh(gBox(1.44, 0.34, 0.94), 0x356296, 0, 1.18, 0.06, b, 0x102238, CLOTH_OPTS);
    mkMesh(gBox(0.36, 0.3, 0.12), 0xffd23a, 0, 1.18, 0.54, b, 0x886600, METAL_GOLD);
    mkMesh(gOcta(0.17, 0), 0x48ecff, 0, 1.18, 0.63, b, 0x14b0d8, { tex: 'none' });
    // Crimson war sash & golden waist buckle
    mkMesh(gBox(1.28, 0.2, 0.86), 0x9e1c2c, 0, 0.84, 0, b, 0x3a0810, CLOTH_OPTS);
    mkMesh(gBox(0.28, 0.22, 0.92), 0xffd23a, 0, 0.84, 0.04, b, 0x775500, METAL_GOLD);

    // Swirling fluffy cloud-mane collar around chest/back
    for (let cIdx = 0; cIdx < 6; cIdx++) {
      const ca = (cIdx / 6) * Math.PI * 2;
      mkMesh(
        gDodeca(0.26, 0),
        0xf7fbff,
        Math.cos(ca) * 0.68,
        1.56,
        Math.sin(ca) * 0.48 - 0.04,
        b,
        0x223850,
        CLOTH_OPTS
      );
    }

    // Articulated fluffy cloud tail with golden tip ring
    const tail = grp(b, 0, 0.78, -0.44);
    for (let k = 0; k < 4; k++) {
      const seg = mkMesh(
        gDodeca(0.18 - k * 0.02, 0),
        k === 3 ? 0xffd23a : 0xf4f9ff,
        0,
        0.08 + k * 0.14,
        -0.16 - k * 0.22,
        tail,
        k === 3 ? 0x996600 : 0x203548,
        k === 3 ? METAL_GOLD : CLOTH_OPTS
      );
      seg.rotation.x = -0.35;
    }

    const legs: THREE.Group[] = [];
    for (const d of [-1, 1]) {
      const leg = grp(b, d * 0.42, 0.68, 0.02);
      mkMesh(gCyl(0.24, 0.2, 0.56, 5), 0xd4dfec, 0, -0.28, 0, leg, 0, CLOTH_OPTS);
      mkMesh(gBox(0.36, 0.14, 0.42), 0x356296, 0, -0.5, 0.04, leg, 0, CLOTH_OPTS);
      mkMesh(gBox(0.38, 0.16, 0.54), 0xffd23a, 0, -0.6, 0.08, leg, 0x775500, METAL_GOLD);
      legs.push(leg);
    }

    const head = grp(b, 0, 1.56, 0.08);
    mkMesh(gDodeca(0.7, 0), 0xdbe6f2, 0, 0.28, 0.08, head, 0x162436, CLOTH_OPTS);
    mkMesh(gBox(0.58, 0.28, 0.44), 0xf6d8b8, 0, 0.12, 0.46, head, 0, SKIN_OPTS);
    for (const d of [-1, 1]) {
      // Cute fluffy monkey ears with warm inner ear
      mkMesh(gDodeca(0.22, 0), 0xdbe6f2, d * 0.66, 0.34, 0.04, head, 0, CLOTH_OPTS);
      mkMesh(gDodeca(0.13, 0), 0xf4b6a2, d * 0.66, 0.34, 0.12, head, 0, SKIN_OPTS);
      // Fierce angled golden brow ridge + glowing cyan-gold eyes + twin tusks
      const brow = mkMesh(gBox(0.22, 0.065, 0.12), 0xffd23a, d * 0.24, 0.44, 0.62, head, 0x775500, METAL_GOLD);
      brow.rotation.z = -d * 0.28;
      mkMesh(gOcta(0.125, 0), 0x48ecff, d * 0.25, 0.33, 0.64, head, 0x10a8d8, { tex: 'none' });
      mkMesh(gOcta(0.055, 0), 0xffffff, d * 0.23, 0.35, 0.72, head, 0xffffff, { tex: 'none' });
      mkMesh(gCone(0.055, 0.16, 4), 0xfff8ea, d * 0.16, 0.19, 0.66, head, 0, { tex: 'none' });
      // Celestial curved golden horns
      mkMesh(gCone(0.2, 0.78, 4), 0xffd23a, d * 0.44, 0.92, -0.02, head, 0x775500, METAL_GOLD).rotation.z = -d * 0.34;
    }
    const headband = mkMesh(gTorus(0.68, 0.065, 4, 10), 0xffd23a, 0, 0.54, 0.08, head, 0x886600, METAL_GOLD);
    headband.rotation.x = Math.PI / 2;
    mkMesh(gOcta(0.13, 0), 0x48ecff, 0, 0.56, 0.72, head, 0x18b8e0, { tex: 'none' });

    const arms: THREE.Group[] = [];
    for (const d of [-1, 1]) {
      const arm = grp(b, d * 0.96, 1.46, 0.04);
      mkMesh(gBox(0.5, 0.34, 0.52), 0x356296, 0, 0.02, 0, arm, 0, CLOTH_OPTS).rotation.z = -d * 0.22;
      mkMesh(gIco(0.3, 0), 0xd4dfec, 0, -0.24, 0.01, arm, 0, CLOTH_OPTS);
      mkMesh(gCyl(0.2, 0.17, 0.58, 5), 0xd4dfec, d * 0.1, -0.62, 0.08, arm, 0, CLOTH_OPTS);
      mkMesh(gBox(0.34, 0.26, 0.34), 0xf6d8b8, d * 0.12, -0.96, 0.14, arm, 0, SKIN_OPTS);
      if (d === 1) {
        const staff = grp(arm, 0.24, -0.88, 0.21);
        mkMesh(gCyl(0.095, 0.095, 2.55, 6), 0xa83228, 0, 0.85, 0, staff, 0x3a0c08, CLOTH_OPTS);
        mkMesh(gCyl(0.13, 0.13, 0.36, 6), 0xffd23a, 0, 2.02, 0, staff, 0x886600, METAL_GOLD);
        mkMesh(gCyl(0.13, 0.13, 0.36, 6), 0xffd23a, 0, -0.32, 0, staff, 0x886600, METAL_GOLD);
        mkMesh(gOcta(0.16, 0), 0x48ecff, 0, 2.26, 0, staff, 0x18b8e0, { tex: 'none' });
      }
      arms.push(arm);
    }

    b.userData.anim = { kind: 0, head, lArm: arms[0], rArm: arms[1], lLeg: legs[0], rLeg: legs[1], tail };
  } else if (z === 1) {
    // Gale Tempest Garuda Sovereign (ครุฑวายุคลั่ง) — children[0] MUST remain main body mesh
    mkMesh(gCyl(0.66, 0.82, 1.38, 6), 0x24665d, 0, 1.16, 0, b, 0x0a302c, bodyOpts);
    mkMesh(gBox(0.78, 0.34, 0.56), 0xd9a85c, 0, 1.44, 0.28, b, 0x664400, METAL_GOLD);
    mkMesh(gOcta(0.19, 0), 0x60ffda, 0, 1.44, 0.6, b, 0x14b892, { tex: 'none' });
    mkMesh(gBox(0.92, 0.16, 0.72), 0x184842, 0, 0.74, 0, b, 0, CLOTH_OPTS);

    // Fanned tail plumes
    const tail = grp(b, 0, 0.72, -0.44);
    for (const ang of [-0.38, -0.14, 0.14, 0.38]) {
      const plume = mkMesh(gBox(0.22, 0.08, 0.72), 0x48e0b8, Math.sin(ang) * 0.26, 0.06, -0.32, tail, 0x107860, CLOTH_OPTS);
      plume.rotation.y = ang;
      plume.rotation.x = 0.24;
    }

    const legs: THREE.Group[] = [];
    for (const d of [-1, 1]) {
      const leg = grp(b, d * 0.36, 0.62, 0.04);
      mkMesh(gCyl(0.17, 0.13, 0.5, 5), 0xd9a85c, 0, -0.25, 0, leg, 0x553d00, METAL_GOLD);
      mkMesh(gBox(0.26, 0.12, 0.32), 0x262d32, 0, -0.56, 0.06, leg, 0, METAL_STEEL);
      mkMesh(gCone(0.1, 0.24, 4), 0xffd23a, 0, -0.54, 0.24, leg, 0x664400, METAL_GOLD).rotation.x = Math.PI * 0.45;
      legs.push(leg);
    }

    const head = grp(b, 0, 1.84, 0.08);
    mkMesh(gDodeca(0.64, 0), 0x358278, 0, 0.18, 0.02, head, 0x104038, CLOTH_OPTS);
    const beak = mkMesh(gCone(0.21, 0.48, 4), 0xffd23a, 0, 0.14, 0.66, head, 0x886600, METAL_GOLD);
    beak.rotation.x = Math.PI * 0.48;
    mkMesh(gOcta(0.12, 0), 0x60ffda, 0, 0.56, 0.48, head, 0x14b892, { tex: 'none' });
    for (const d of [-1, 1]) {
      const brow = mkMesh(gBox(0.2, 0.06, 0.12), 0xffd23a, d * 0.22, 0.36, 0.54, head, 0x775500, METAL_GOLD);
      brow.rotation.z = -d * 0.32;
      mkMesh(gOcta(0.13, 0), 0xffe066, d * 0.25, 0.25, 0.56, head, 0xaa8000, { tex: 'none' });
      mkMesh(gOcta(0.05, 0), 0xffffff, d * 0.24, 0.27, 0.65, head, 0xffffff, { tex: 'none' });
      mkMesh(gCone(0.2, 0.88, 4), 0xf4e6be, d * 0.4, 0.72, -0.12, head, 0x204840, CLOTH_OPTS).rotation.z = -d * 0.36;
    }

    const windHalo = grp(b, 0, 1.7, -0.38);
    const whRing = mkMesh(gTorus(1.18, 0.055, 4, 12), 0x80ffda, 0, 0, 0, windHalo, 0x20b090, { tex: 'none' });
    whRing.rotation.x = Math.PI * 0.08;
    for (let k = 0; k < 6; k++) {
      const wa = (k / 6) * Math.PI * 2;
      mkMesh(gOcta(0.13, 0), 0xa0ffea, Math.cos(wa) * 1.18, Math.sin(wa) * 1.18, 0, windHalo, 0x20c090, { tex: 'none' });
    }

    const arms: THREE.Group[] = [];
    const wings: THREE.Group[] = [];
    for (const d of [-1, 1]) {
      const arm = grp(b, d * 0.84, 1.44, 0.12);
      mkMesh(gBox(0.36, 0.26, 0.36), 0xd9a85c, 0, 0.04, 0, arm, 0x664400, METAL_GOLD).rotation.z = -d * 0.22;
      mkMesh(gCyl(0.16, 0.14, 0.56, 5), 0x2f7d72, d * 0.06, -0.26, 0.04, arm, 0x0a302c, CLOTH_OPTS).rotation.z = d * 0.3;
      mkMesh(gCone(0.11, 0.32, 4), 0xffd23a, d * 0.18, -0.6, 0.12, arm, 0x664400, METAL_GOLD).rotation.x = Math.PI;
      arms.push(arm);

      const wg = grp(b, d * 0.44, 1.56, -0.26);
      for (let k = 0; k < 4; k++) {
        const wing = mkMesh(
          gBox(1.42 - k * 0.2, 0.1, 0.34 - k * 0.04),
          k === 0 ? 0x66f2c8 : 0x289a84,
          d * (0.6 - k * 0.1),
          0.1 - k * 0.18,
          -0.02,
          wg,
          0x107058,
          CLOTH_OPTS
        );
        wing.rotation.z = d * (0.42 - k * 0.18);
        wing.rotation.y = -d * 0.3;
      }
      wings.push(wg);
    }

    b.userData.anim = { kind: 1, head, lArm: arms[0], rArm: arms[1], lWing: wings[0], rWing: wings[1], windHalo, lLeg: legs[0], rLeg: legs[1], tail };
  } else if (z === 2) {
    // Volcanic Furnace Magma Titan (ยักษ์อัคคีเตาหลอม) — children[0] MUST remain main body mesh
    mkMesh(gDodeca(1.06, 0), 0x2e1a1e, 0, 1.18, 0, b, 0x280600, { flatShading: true, tex: 'none', unique: true });
    mkMesh(gIco(0.76, 0), 0xff5a12, 0, 1.22, 0.12, b, 0xff4500, { tex: 'none' });
    mkMesh(gBox(0.56, 0.56, 0.2), 0xffb830, 0, 1.26, 0.78, b, 0xff6600, { tex: 'none' }).rotation.z = Math.PI / 4;
    mkMesh(gBox(1.32, 0.22, 1.04), 0x3b282c, 0, 0.64, 0, b, 0, METAL_STEEL);
    // Dorsal obsidian spikes
    for (let s = 0; s < 3; s++) {
      const sp = mkMesh(gCone(0.18 - s * 0.03, 0.55 - s * 0.08, 4), 0xff6a18, 0, 1.72 - s * 0.32, -0.78, b, 0xc83000, { tex: 'none' });
      sp.rotation.x = -Math.PI * 0.38;
    }

    const head = grp(b, 0, 1.88, 0.08);
    mkMesh(gDodeca(0.58, 0), 0x2d181c, 0, 0.2, 0.02, head, 0x3a0800, { tex: 'none' });
    mkMesh(gBox(0.48, 0.18, 0.36), 0xff6818, 0, 0.0, 0.3, head, 0xcc3800, { tex: 'none' });
    for (const d of [-1, 1]) {
      const brow = mkMesh(gBox(0.22, 0.075, 0.14), 0xff9228, d * 0.24, 0.34, 0.46, head, 0xc83800, { tex: 'none' });
      brow.rotation.z = -d * 0.3;
      mkMesh(gOcta(0.14, 0), 0xfff06a, d * 0.26, 0.22, 0.5, head, 0xffaa00, { tex: 'none' });
      mkMesh(gCone(0.065, 0.18, 4), 0xfff3d8, d * 0.18, 0.08, 0.48, head, 0xaa6600, { tex: 'none' });
      mkMesh(gCone(0.26, 0.98, 4), 0xff8a2a, d * 0.5, 0.68, -0.02, head, 0xcc3800, { tex: 'none' }).rotation.z = -d * 0.28;
    }

    const legs: THREE.Group[] = [];
    const arms: THREE.Group[] = [];
    const shards: THREE.Mesh[] = [];
    for (const d of [-1, 1]) {
      const leg = grp(b, d * 0.44, 0.62, 0);
      mkMesh(gBox(0.42, 0.56, 0.44), 0x2e1a1e, 0, -0.28, 0, leg, 0x280600, { tex: 'none' });
      mkMesh(gBox(0.48, 0.16, 0.54), 0x1d0f12, 0, -0.54, 0.05, leg, 0x300800, { tex: 'none' });
      legs.push(leg);

      const arm = grp(b, d * 1.08, 1.54, 0.02);
      mkMesh(gBox(0.62, 0.68, 0.62), 0x3b1b20, 0, 0, -0.02, arm, 0x280800, { tex: 'none' }).rotation.z = -d * 0.22;
      mkMesh(gCone(0.24, 0.58, 4), 0xff7018, d * 0.06, 0.44, -0.02, arm, 0xff4000, { tex: 'none' });
      mkMesh(gBox(0.44, 0.64, 0.44), 0x2e1a1e, d * 0.12, -0.64, 0.1, arm, 0x3a0800, { tex: 'none' });
      mkMesh(gIco(0.34, 0), 0xff6a1a, d * 0.12, -1.02, 0.16, arm, 0xff3800, { tex: 'none' });
      arms.push(arm);

      shards.push(mkMesh(gDodeca(0.24, 0), 0xff6818, d * 1.48, 2.08, -0.35, b, 0xcc3800, { tex: 'none' }));
    }

    b.userData.anim = { kind: 2, head, lArm: arms[0], rArm: arms[1], lLeg: legs[0], rLeg: legs[1], shards };
  } else {
    // Abyssal Star-Dragon Sovereign (จักรพรรดิมังกรทมิฬ - Zone 3) — children[0] MUST remain main body mesh
    mkMesh(gCyl(0.72, 0.94, 1.56, 6), 0x3a1856, 0, 1.2, 0, b, 0x200a35, bodyOpts);
    mkMesh(gBox(0.78, 1.06, 0.24), 0xd99f26, 0, 1.24, 0.64, b, 0x5a3a00, METAL_GOLD);
    mkMesh(gOcta(0.24, 0), 0xff3a88, 0, 1.34, 0.82, b, 0xd01868, { tex: 'none', roughness: 0.12 });

    const legs: THREE.Group[] = [];
    for (const d of [-1, 1]) {
      const leg = grp(b, d * 0.42, 0.62, 0.02);
      mkMesh(gCyl(0.22, 0.17, 0.5, 5), 0x4d2172, 0, -0.25, 0, leg, 0x2a1045, CLOTH_OPTS);
      mkMesh(gBox(0.32, 0.14, 0.44), 0xd99f26, 0, -0.55, 0.06, leg, 0x5a3a00, METAL_GOLD);
      legs.push(leg);
    }

    const tail = grp(b, 0, 0.68, -0.45);
    for (let k = 0; k < 4; k++) {
      const seg = mkMesh(
        gCone(0.24 - k * 0.035, 0.48, 5),
        k === 3 ? 0xffd23a : 0x4d2172,
        0,
        -0.04 - k * 0.08,
        -0.1 - k * 0.32,
        tail,
        k === 3 ? 0x886600 : 0x2a1045,
        k === 3 ? METAL_GOLD : CLOTH_OPTS
      );
      seg.rotation.x = -Math.PI * 0.46;
    }

    const head = grp(b, 0, 1.92, 0.14);
    mkMesh(gDodeca(0.72, 0), 0x4d2172, 0, 0.16, 0.04, head, 0x2a1045, CLOTH_OPTS);
    mkMesh(gBox(0.54, 0.36, 0.66), 0x5c2b84, 0, 0.06, 0.56, head, 0x2a1045, CLOTH_OPTS);
    for (const d of [-1, 1]) {
      const brow = mkMesh(gBox(0.22, 0.06, 0.14), 0xffd23a, d * 0.24, 0.34, 0.68, head, 0x775500, METAL_GOLD);
      brow.rotation.z = -d * 0.32;
      mkMesh(gCone(0.065, 0.2, 4), 0xf6f0dc, d * 0.16, -0.14, 0.8, head, 0, { tex: 'none' }).rotation.x = Math.PI;
      mkMesh(gCone(0.05, 0.34, 4), 0xffd23a, d * 0.32, 0.08, 0.78, head, 0x886600, METAL_GOLD).rotation.z = -d * 0.8;
      mkMesh(gCone(0.2, 1.2, 5), 0xffd23a, d * 0.42, 0.78, -0.2, head, 0x886600, METAL_GOLD).rotation.z = -d * 0.28;
      mkMesh(gCone(0.11, 0.52, 4), 0xffd23a, d * 0.66, 0.88, -0.2, head, 0x886600, METAL_GOLD).rotation.z = -d * 0.65;
      mkMesh(gOcta(0.14, 0), 0xff4070, d * 0.25, 0.23, 0.74, head, 0xcc1038, { tex: 'none' });
      mkMesh(gOcta(0.05, 0), 0xffffff, d * 0.24, 0.25, 0.84, head, 0xffffff, { tex: 'none' });
    }

    const crown = grp(b, 0, 2.86, 0.24);
    mkMesh(gOcta(0.25, 0), 0xff3a88, 0, -0.01, 0.2, crown, 0xd01868, { tex: 'none', roughness: 0.12 });
    const voidCrown = mkMesh(gTorus(0.52, 0.05, 4, 10), 0xd460ff, 0, 0.01, -0.05, crown, 0x8020d0, { tex: 'none' });
    voidCrown.rotation.x = Math.PI / 2;

    const arms: THREE.Group[] = [];
    const wings: THREE.Group[] = [];
    for (const d of [-1, 1]) {
      const arm = grp(b, d * 0.94, 1.58, 0.04);
      mkMesh(gBox(0.5, 0.36, 0.54), 0xd99f26, 0, 0, 0, arm, 0x5a3a00, METAL_GOLD).rotation.z = -d * 0.24;
      mkMesh(gCyl(0.2, 0.16, 0.64, 5), 0x4d2172, d * 0.08, -0.5, 0.12, arm, 0x2a1045, CLOTH_OPTS);
      mkMesh(gCone(0.12, 0.32, 4), 0xffd23a, d * 0.08, -0.9, 0.18, arm, 0x886600, METAL_GOLD).rotation.x = Math.PI;
      arms.push(arm);

      const wg = grp(b, d * 0.5, 1.62, -0.32);
      const wing = mkMesh(gBox(1.58, 0.1, 0.72), 0x8636cc, d * 0.74, 0, -0.02, wg, 0x401070, CLOTH_OPTS);
      wing.rotation.z = d * 0.4;
      wing.rotation.y = -d * 0.32;
      const spine = mkMesh(gBox(1.64, 0.085, 0.11), 0xffd23a, d * 0.74, 0.13, 0.29, wg, 0x886600, METAL_GOLD);
      spine.rotation.z = d * 0.4;
      spine.rotation.y = -d * 0.32;
      wings.push(wg);
    }

    b.userData.anim = { kind: 3, head, lArm: arms[0], rArm: arms[1], lLeg: legs[0], rLeg: legs[1], lWing: wings[0], rWing: wings[1], tail, crown };
  }

  const blob = createBlobShadow(z === 3 ? 1.58 : 1.46);
  blob.position.y = 0.015;
  b.add(blob);

  b.traverse((m) => {
    if ((m as THREE.Mesh).isMesh) {
      const mesh = m as THREE.Mesh;
      const mat = mesh.material as THREE.MeshStandardMaterial | undefined;
      mesh.receiveShadow = false;
      mesh.castShadow = Boolean(mat && !mat.transparent && !mat.polygonOffset && !mesh.userData?.noHit);
    }
  });
  return b;
}

/**
 * Faceted low-poly Zone-themed Cute-Fierce Demon Monsters (4 distinct island species).
 * NOTE: m.children[0] MUST remain the main torso mesh with `unique: true` for sect.ts aura().
 */
export function buildMonsterMesh(zoneIdx: number, zoneColor: number, isElite: boolean): THREE.Group {
  const m = new THREE.Group();
  const z = zoneIdx % 4;
  m.scale.setScalar(0.36 + Math.min(5, zoneIdx) * 0.02);
  const col = new THREE.Color(zoneColor).multiplyScalar(isElite ? 1.12 : 0.78).getHex();
  const darkCol = new THREE.Color(col).multiplyScalar(0.54).getHex();
  const accentCol = isElite ? 0xffd23a : new THREE.Color(zoneColor).lerp(new THREE.Color(0xffffff), 0.38).getHex();
  const em = isElite ? new THREE.Color(zoneColor).multiplyScalar(0.34).getHex() : 0;
  const hornCol = isElite ? 0xffd23a : 0xf4e8ce;
  const hornEm = isElite ? 0x664400 : 0;
  const bodyOpts = { ...CLOTH_OPTS, unique: true };

  let head: THREE.Group;
  const arms: THREE.Group[] = [];
  const wings: THREE.Group[] = [];
  let tailPivot: THREE.Group | undefined;
  let hoverBase: THREE.Group | undefined;
  let auraRing: THREE.Group | undefined;

  if (z === 0) {
    // 🌩️ Zone 0: Cloud-Thunder Raijin Spirit (อสูรเมฆาอัสนีลอยฟ้า — ไร้ขา)
    const torso = mkMesh(gDodeca(0.33, 0), col, 0, 0.74, 0, m, em, bodyOpts);
    torso.scale.set(1.14, 0.96, 0.94);
    mkMesh(gBox(0.46, 0.26, 0.38), darkCol, 0, 0.72, 0.08, m, 0, CLOTH_OPTS);
    mkMesh(gBox(0.5, 0.11, 0.42), 0x8b1e2c, 0, 0.52, 0, m, 0x30080e, CLOTH_OPTS);
    if (isElite) {
      mkMesh(gOcta(0.09, 0), 0xffd23a, 0, 0.78, 0.28, m, 0xaa6600, { tex: 'none' });
    }
    // Fluffy spiky cloud collar around neck
    for (let ci = 0; ci < 5; ci++) {
      const ca = (ci / 5) * Math.PI * 2;
      mkMesh(gDodeca(0.12, 0), 0xf2f8ff, Math.cos(ca) * 0.26, 0.96, Math.sin(ca) * 0.22, m, 0x203548, CLOTH_OPTS);
    }

    // Legless floating cloud-djinn tail & crackling waist vortex ring
    tailPivot = grp(m, 0, 0.5, -0.04);
    const djinnTail = mkMesh(gCone(0.24, 0.42, 6), 0xe6f2ff, 0, -0.18, -0.06, tailPivot, 0x24405c, CLOTH_OPTS);
    djinnTail.rotation.x = Math.PI * 0.88;
    for (let ci = 0; ci < 4; ci++) {
      const ca = (ci / 4) * Math.PI * 2 + 0.4;
      mkMesh(gDodeca(0.11, 0), 0xf2f8ff, Math.cos(ca) * 0.2, -0.04, Math.sin(ca) * 0.2, tailPivot, 0x203548, CLOTH_OPTS);
    }
    hoverBase = grp(m, 0, 0.28, 0);
    const thunderRing = mkMesh(gTorus(0.28, 0.025, 4, 10), accentCol, 0, 0, 0, hoverBase, 0x3070b0, { tex: 'none' });
    thunderRing.rotation.x = Math.PI / 2;

    head = grp(m, 0, 1.02, 0.04);
    mkMesh(gDodeca(0.32, 0), col, 0, 0.2, 0.02, head, em, CLOTH_OPTS);
    mkMesh(gBox(0.32, 0.13, 0.24), 0xf0c9a8, 0, 0.08, 0.2, head, 0, SKIN_OPTS);
    for (const d of [-1, 1]) {
      mkMesh(gDodeca(0.09, 0), col, d * 0.3, 0.24, 0, head, em, CLOTH_OPTS);
      const brow = mkMesh(gBox(0.12, 0.036, 0.06), 0x2a1810, d * 0.12, 0.29, 0.29, head, 0, CLOTH_OPTS);
      brow.rotation.z = -d * 0.32;
      mkMesh(gOcta(0.062, 0), 0xffc838, d * 0.12, 0.21, 0.28, head, 0xc86a00, { tex: 'none' });
      mkMesh(gOcta(0.024, 0), 0xffffff, d * 0.11, 0.22, 0.32, head, 0xffffff, { tex: 'none' });
      mkMesh(gCone(0.032, 0.09, 4), 0xfff8e8, d * 0.09, 0.12, 0.32, head, 0, { tex: 'none' });
      mkMesh(gCone(0.085, 0.32, 4), hornCol, d * 0.19, 0.48, 0.02, head, hornEm, { tex: 'none' }).rotation.z = -d * 0.34;
    }

    for (const d of [-1, 1]) {
      const arm = grp(m, d * 0.4, 0.94, 0.03);
      mkMesh(gIco(0.16, 0), accentCol, 0, 0.02, 0, arm, hornEm, CLOTH_OPTS);
      mkMesh(gCyl(0.095, 0.085, 0.34, 5), col, d * 0.03, -0.22, 0.04, arm, em, CLOTH_OPTS);
      mkMesh(gDodeca(0.13, 0), darkCol, d * 0.04, -0.42, 0.08, arm, 0, CLOTH_OPTS);
      mkMesh(gCone(0.048, 0.14, 4), hornCol, d * 0.04, -0.54, 0.1, arm, hornEm, { tex: 'none' }).rotation.x = Math.PI * 0.86;
      arms.push(arm);
    }

    if (isElite) {
      auraRing = grp(m, 0, 1.02, -0.24);
      const rRing = mkMesh(gTorus(0.42, 0.026, 4, 10), 0xffd23a, 0, 0, 0, auraRing, 0xaa7000, METAL_GOLD);
      rRing.rotation.x = Math.PI * 0.06;
      for (let ti = 0; ti < 4; ti++) {
        const ta = (ti / 4) * Math.PI * 2 + Math.PI * 0.25;
        mkMesh(gOcta(0.06, 0), 0x48ecff, Math.cos(ta) * 0.42, Math.sin(ta) * 0.42, 0, auraRing, 0x18b8e0, { tex: 'none' });
      }
    }
  } else if (z === 1) {
    // 🌬️ Zone 1: Gale Wind-Lynx Tengu Sprite (อสูรวายุกรงเล็บหยก — ลอยตัวบนพายุหมุน ไร้ขา)
    const torso = mkMesh(gCyl(0.28, 0.21, 0.52, 6), 0x1f766a, 0, 0.76, 0, m, em, bodyOpts);
    torso.scale.set(1.12, 1.0, 0.88);
    mkMesh(gBox(0.38, 0.24, 0.3), 0xe6f6ee, 0, 0.82, 0.09, m, 0x14483e, CLOTH_OPTS);
    mkMesh(gBox(0.44, 0.1, 0.36), 0xd4a448, 0, 0.54, 0, m, 0x5c4200, METAL_GOLD);
    mkMesh(gOcta(0.085, 0), 0x62ffe0, 0, 0.85, 0.26, m, 0x18b896, { tex: 'none' });

    // Whirlwind vortex funnel underneath (no legs)
    hoverBase = grp(m, 0, 0.34, 0);
    mkMesh(gCyl(0.24, 0.05, 0.38, 6), 0x4ae0bd, 0, 0, 0, hoverBase, 0x148a70, CLOTH_OPTS);
    const windRing = mkMesh(gTorus(0.3, 0.024, 4, 12), 0xa8ffea, 0, -0.06, 0, hoverBase, 0x20c89e, { tex: 'none' });
    windRing.rotation.x = Math.PI / 2;

    tailPivot = grp(m, 0, 0.56, -0.22);
    for (const ang of [-0.26, 0, 0.26]) {
      const plume = mkMesh(gBox(0.11, 0.045, 0.44), 0x54eac4, ang * 0.24, 0.03, -0.18, tailPivot, 0x107058, CLOTH_OPTS);
      plume.rotation.y = ang;
      plume.rotation.x = 0.24;
    }

    head = grp(m, 0, 1.04, 0.05);
    mkMesh(gDodeca(0.29, 0), 0x26887a, 0, 0.17, 0.01, head, em, CLOTH_OPTS);
    mkMesh(gBox(0.26, 0.13, 0.26), 0xe6f6ee, 0, 0.06, 0.18, head, 0, CLOTH_OPTS);
    const snout = mkMesh(gCone(0.08, 0.22, 4), 0xffd24a, 0, 0.11, 0.31, head, 0x775500, METAL_GOLD);
    snout.rotation.x = Math.PI * 0.46;
    for (const d of [-1, 1]) {
      const ear = mkMesh(gCone(0.08, 0.34, 4), 0x60f0c8, d * 0.2, 0.42, -0.02, head, 0x147058, CLOTH_OPTS);
      ear.rotation.z = -d * 0.3;
      const brow = mkMesh(gBox(0.11, 0.032, 0.06), 0x123e38, d * 0.11, 0.26, 0.26, head, 0, CLOTH_OPTS);
      brow.rotation.z = -d * 0.34;
      mkMesh(gOcta(0.058, 0), 0x72ffe6, d * 0.11, 0.18, 0.25, head, 0x18c49e, { tex: 'none' });
      mkMesh(gOcta(0.022, 0), 0xffffff, d * 0.1, 0.19, 0.29, head, 0xffffff, { tex: 'none' });
    }

    for (const d of [-1, 1]) {
      const arm = grp(m, d * 0.36, 0.94, 0.04);
      mkMesh(gIco(0.14, 0), 0x54eac4, 0, 0.02, 0, arm, 0x107058, CLOTH_OPTS);
      mkMesh(gCyl(0.08, 0.068, 0.34, 5), 0x1f766a, d * 0.03, -0.2, 0.03, arm, em, CLOTH_OPTS);
      mkMesh(gBox(0.04, 0.3, 0.15), 0x72ffe6, d * 0.08, -0.26, -0.06, arm, 0x149074, CLOTH_OPTS).rotation.x = -0.32;
      mkMesh(gCone(0.05, 0.15, 4), hornCol, d * 0.04, -0.44, 0.06, arm, hornEm, { tex: 'none' }).rotation.x = Math.PI * 0.9;
      arms.push(arm);

      const wg = grp(m, d * 0.22, 0.92, -0.16);
      for (let f = 0; f < 2; f++) {
        const feather = mkMesh(
          gBox(0.56 - f * 0.12, 0.05, 0.18 - f * 0.03),
          f === 0 ? 0x66f5cc : 0x24967e,
          d * (0.26 - f * 0.05),
          0.03 - f * 0.08,
          -0.02,
          wg,
          0x106852,
          CLOTH_OPTS
        );
        feather.rotation.z = d * (0.4 - f * 0.16);
        feather.rotation.y = -d * 0.26;
      }
      wings.push(wg);
    }
  } else if (z === 2) {
    // 🔥 Zone 2: Magma-Core Obsidian Djinn (อสูรเกราะหินลาวาลอยตัว — แกนหลอมละลายไร้ขา)
    const torso = mkMesh(gDodeca(0.36, 0), 0x351b1e, 0, 0.76, 0, m, em, bodyOpts);
    torso.scale.set(1.18, 0.96, 1.0);
    mkMesh(gIco(0.24, 0), 0xff5a18, 0, 0.76, 0.14, m, 0xff3800, { tex: 'none' });
    mkMesh(gOcta(0.11, 0), 0xffc838, 0, 0.78, 0.34, m, 0xff8000, { tex: 'none' });
    mkMesh(gDodeca(0.32, 0), 0x221114, 0, 0.78, -0.2, m, 0x380800, { tex: 'none' });
    for (let s = 0; s < 3; s++) {
      const sp = mkMesh(gCone(0.07, 0.22 - s * 0.025, 4), 0xff7020, 0, 0.94 - s * 0.17, -0.36, m, 0xc83000, { tex: 'none' });
      sp.rotation.x = -Math.PI * 0.42;
    }

    // Tapered floating obsidian-magma spire + orbiting ember stones (no legs)
    hoverBase = grp(m, 0, 0.36, 0);
    const magmaSpire = mkMesh(gCone(0.25, 0.42, 6), 0x261216, 0, -0.02, 0, hoverBase, 0x3a0800, { tex: 'none' });
    magmaSpire.rotation.x = Math.PI;
    mkMesh(gOcta(0.1, 0), 0xff8824, 0, -0.18, 0, hoverBase, 0xff4500, { tex: 'none' });
    for (let r = 0; r < 3; r++) {
      const ra = (r / 3) * Math.PI * 2;
      mkMesh(gDodeca(0.08, 0), 0xff6e20, Math.cos(ra) * 0.32, 0.04, Math.sin(ra) * 0.32, hoverBase, 0xc82800, { tex: 'none' });
    }

    tailPivot = grp(m, 0, 0.5, -0.26);
    const lTail = mkMesh(gCone(0.09, 0.38, 5), 0xff5a18, 0, -0.02, -0.14, tailPivot, 0xc82400, { tex: 'none' });
    lTail.rotation.x = -Math.PI * 0.56;

    head = grp(m, 0, 1.05, 0.06);
    mkMesh(gDodeca(0.3, 0), 0x2b1518, 0, 0.17, 0.02, head, em, { tex: 'none' });
    mkMesh(gBox(0.3, 0.13, 0.22), 0xff5e1c, 0, 0.04, 0.19, head, 0xd03000, { tex: 'none' });
    for (const d of [-1, 1]) {
      const brow = mkMesh(gBox(0.12, 0.038, 0.07), 0xff8c28, d * 0.12, 0.27, 0.27, head, 0xc83800, { tex: 'none' });
      brow.rotation.z = -d * 0.32;
      mkMesh(gOcta(0.062, 0), 0xffe858, d * 0.12, 0.19, 0.26, head, 0xff9800, { tex: 'none' });
      mkMesh(gCone(0.034, 0.095, 4), 0xfff2dc, d * 0.1, 0.1, 0.29, head, 0, { tex: 'none' });
      mkMesh(gCone(0.1, 0.42, 4), 0xff7c24, d * 0.22, 0.44, 0, head, 0xd03800, { tex: 'none' }).rotation.z = -d * 0.32;
    }

    for (const d of [-1, 1]) {
      const arm = grp(m, d * 0.43, 0.94, 0.03);
      mkMesh(gBox(0.24, 0.24, 0.24), 0x3b1a1e, 0, 0.04, 0, arm, 0, { tex: 'none' }).rotation.z = -d * 0.24;
      mkMesh(gCone(0.085, 0.24, 4), 0xff6e24, d * 0.04, 0.21, 0, arm, 0xc82800, { tex: 'none' });
      mkMesh(gBox(0.18, 0.34, 0.18), 0x2e1518, d * 0.04, -0.22, 0.04, arm, 0, { tex: 'none' });
      mkMesh(gIco(0.145, 0), 0xff741c, d * 0.05, -0.43, 0.08, arm, 0xff3a00, { tex: 'none' });
      arms.push(arm);
    }
  } else {
    // 🐉 Zone 3: Abyssal Astral Wyrm-Spirit (อสูรมังกรทมิฬลอยฟ้า — ลำตัวพญานาค/มังกรไร้ขา)
    const torso = mkMesh(gCyl(0.31, 0.22, 0.56, 6), 0x48206a, 0, 0.76, 0, m, em, bodyOpts);
    torso.scale.set(1.14, 1.0, 0.9);
    mkMesh(gBox(0.36, 0.42, 0.16), 0xd8a02a, 0, 0.76, 0.22, m, 0x5c3c00, METAL_GOLD);
    mkMesh(gOcta(0.105, 0), 0xff4690, 0, 0.8, 0.32, m, 0xc81860, { tex: 'none' });
    for (let s = 0; s < 3; s++) {
      const sp = mkMesh(gCone(0.055, 0.2 - s * 0.02, 4), 0xffd24a, 0, 0.94 - s * 0.16, -0.26, m, 0x775500, METAL_GOLD);
      sp.rotation.x = -Math.PI * 0.42;
    }

    // Serpentine legless lower wyrm body & curling astral tail
    tailPivot = grp(m, 0, 0.5, -0.02);
    for (let k = 0; k < 4; k++) {
      const seg = mkMesh(
        gCone(0.2 - k * 0.036, 0.26, 6),
        k === 3 ? 0xffd24a : 0x5c2b84,
        0,
        -0.1 - k * 0.04,
        -0.06 - k * 0.16,
        tailPivot,
        k === 3 ? 0x775500 : em,
        k === 3 ? METAL_GOLD : CLOTH_OPTS
      );
      seg.rotation.x = -Math.PI * (0.62 - k * 0.05);
    }
    hoverBase = grp(m, 0, 0.3, 0);
    const astralRing = mkMesh(gTorus(0.27, 0.022, 4, 12), 0xd460ff, 0, 0, 0, hoverBase, 0x8020d0, { tex: 'none' });
    astralRing.rotation.x = Math.PI / 2;

    head = grp(m, 0, 1.05, 0.06);
    mkMesh(gDodeca(0.29, 0), 0x58287e, 0, 0.16, 0.02, head, em, CLOTH_OPTS);
    mkMesh(gBox(0.24, 0.15, 0.28), 0x6c3599, 0, 0.07, 0.23, head, em, CLOTH_OPTS);
    mkMesh(gOcta(0.06, 0), 0xff4690, 0, 0.32, 0.24, head, 0xc81860, { tex: 'none' });
    for (const d of [-1, 1]) {
      const brow = mkMesh(gBox(0.11, 0.032, 0.06), 0xffd24a, d * 0.11, 0.26, 0.26, head, 0x775500, METAL_GOLD);
      brow.rotation.z = -d * 0.32;
      mkMesh(gOcta(0.058, 0), 0xff4668, d * 0.11, 0.19, 0.26, head, 0xcc1030, { tex: 'none' });
      mkMesh(gOcta(0.022, 0), 0xffffff, d * 0.1, 0.2, 0.3, head, 0xffffff, { tex: 'none' });
      mkMesh(gCone(0.03, 0.09, 4), 0xf8f0dc, d * 0.08, -0.02, 0.35, head, 0, { tex: 'none' }).rotation.x = Math.PI;
      mkMesh(gCone(0.09, 0.44, 5), 0xd460ff, d * 0.18, 0.44, -0.05, head, 0x7010c0, { tex: 'none' }).rotation.z = -d * 0.28;
    }

    for (const d of [-1, 1]) {
      const arm = grp(m, d * 0.39, 0.94, 0.03);
      mkMesh(gBox(0.2, 0.15, 0.22), 0xd8a02a, 0, 0.02, 0, arm, 0x5c3c00, METAL_GOLD).rotation.z = -d * 0.22;
      mkMesh(gCyl(0.085, 0.072, 0.34, 5), 0x58287e, d * 0.03, -0.21, 0.04, arm, em, CLOTH_OPTS);
      mkMesh(gCone(0.055, 0.16, 4), 0xffd24a, d * 0.04, -0.42, 0.07, arm, 0x775500, METAL_GOLD).rotation.x = Math.PI * 0.88;
      arms.push(arm);

      const wg = grp(m, d * 0.24, 0.92, -0.18);
      const wingMem = mkMesh(gBox(0.58, 0.045, 0.28), 0x8636cc, d * 0.28, 0, 0, wg, 0x401070, CLOTH_OPTS);
      wingMem.rotation.z = d * 0.4;
      wingMem.rotation.y = -d * 0.3;
      const wingRib = mkMesh(gBox(0.6, 0.04, 0.05), 0xffd24a, d * 0.28, 0.05, 0.12, wg, 0x775500, METAL_GOLD);
      wingRib.rotation.z = d * 0.4;
      wingRib.rotation.y = -d * 0.3;
      wings.push(wg);
    }

    if (isElite) {
      auraRing = grp(m, 0, 0.98, -0.24);
      const vRing = mkMesh(gTorus(0.4, 0.024, 4, 10), 0xd460ff, 0, 0, 0, auraRing, 0x8020d0, { tex: 'none' });
      vRing.rotation.x = Math.PI * 0.06;
    }
  }

  if (isElite) {
    const crest = mkMesh(gTorus(0.25, 0.03, 4, 8), 0xffd23a, 0, 0.45, -0.06, head, 0xaa7700, METAL_GOLD);
    crest.rotation.x = Math.PI * 0.2;
  }

  const blob = createBlobShadow(isElite ? 0.84 : 0.74);
  blob.position.y = 0.015;
  m.add(blob);

  m.userData.anim = {
    kind: z,
    head,
    lArm: arms[0],
    rArm: arms[1],
    tail: tailPivot,
    hoverBase,
    lWing: wings[0],
    rWing: wings[1],
    auraRing,
    blob,
  };

  m.traverse((o) => {
    if ((o as THREE.Mesh).isMesh) {
      const mesh = o as THREE.Mesh;
      const mat = mesh.material as THREE.MeshStandardMaterial | undefined;
      mesh.receiveShadow = false;
      mesh.castShadow = Boolean(mat && !mat.transparent && !mat.polygonOffset && !mesh.userData?.noHit);
    }
  });
  return m;
}

/**
 * Six distinct low-poly Monster Group silhouettes for Eternal Island & multi-tribe encounters.
 * NOTE: children[0] MUST remain the main torso mesh with `unique: true` for sect.ts aura().
 */
export function buildMonsterGroupMesh(
  groupId: MonsterGroupId,
  groupColor: number,
  isElite: boolean,
  isBoss: boolean,
  powerTier = 0
): THREE.Group {
  const m = new THREE.Group();
  const baseC = new THREE.Color(groupColor);
  const col = baseC.clone().multiplyScalar(isBoss ? 1.16 : isElite ? 1.05 : 0.84).getHex();
  const darkCol = baseC.clone().multiplyScalar(0.48).getHex();
  const accentCol = isBoss ? 0xffd24c : isElite ? 0xffe48a : baseC.clone().lerp(new THREE.Color(0xffffff), 0.35).getHex();
  const emMul = isBoss ? 0.38 : isElite ? 0.24 : powerTier >= 2 ? 0.16 : 0.05;
  const em = baseC.clone().multiplyScalar(emMul).getHex();
  const bodyOpts = { ...CLOTH_OPTS, unique: true };

  let head: THREE.Group | undefined;
  let lArm: THREE.Group | undefined;
  let rArm: THREE.Group | undefined;
  let lLeg: THREE.Group | undefined;
  let rLeg: THREE.Group | undefined;
  let tail: THREE.Group | undefined;
  let lWing: THREE.Group | undefined;
  let rWing: THREE.Group | undefined;
  let auraRing: THREE.Group | undefined;

  if (groupId === 'beast') {
    // 🐺 Feral Clawed Beast — hunched wolf/tiger silhouette with snout, ears, fangs & triple claws
    const torso = mkMesh(gCyl(0.32, 0.25, 0.58, 6), 0x8a4826, 0, 0.64, 0.04, m, em, bodyOpts);
    torso.scale.set(1.22, 1.0, 0.96);
    torso.rotation.x = 0.24;
    mkMesh(gDodeca(0.3, 0), 0xc8743c, 0, 0.72, 0.14, m, 0, CLOTH_OPTS);
    mkMesh(gBox(0.56, 0.14, 0.42), 0x3b2216, 0, 0.4, 0.02, m, 0, CLOTH_OPTS);

    tail = grp(m, 0, 0.42, -0.28);
    const tailM = mkMesh(gCone(0.11, 0.66, 5), 0x9b542c, 0, 0.06, -0.22, tail, 0, CLOTH_OPTS);
    tailM.rotation.x = -Math.PI * 0.65;

    head = grp(m, 0, 0.92, 0.16);
    mkMesh(gDodeca(0.29, 0), 0x9b542c, 0, 0.14, 0, head, em, CLOTH_OPTS);
    mkMesh(gBox(0.24, 0.17, 0.34), 0x5c301c, 0, 0.04, 0.26, head, 0, CLOTH_OPTS);
    for (const d of [-1, 1]) {
      mkMesh(gCone(0.08, 0.28, 4), 0xc8743c, d * 0.2, 0.36, -0.02, head, 0, CLOTH_OPTS).rotation.z = -d * 0.24;
      mkMesh(gCone(0.032, 0.1, 4), 0xffffff, d * 0.08, -0.02, 0.4, head, 0, { tex: 'none' }).rotation.x = Math.PI;
      mkMesh(gOcta(0.058, 0), 0xffc83a, d * 0.12, 0.18, 0.25, head, 0xc87000, { tex: 'none' });
    }

    const legs: THREE.Group[] = [];
    const arms: THREE.Group[] = [];
    for (const d of [-1, 1]) {
      const leg = grp(m, d * 0.18, 0.39, -0.02);
      mkMesh(gCyl(0.12, 0.09, 0.38, 5), 0x6b351b, 0, -0.18, 0, leg, 0, CLOTH_OPTS);
      mkMesh(gBox(0.2, 0.09, 0.28), 0x2e1a10, 0, -0.35, 0.05, leg, 0, CLOTH_OPTS);
      legs.push(leg);

      const arm = grp(m, d * 0.42, 0.84, 0.1);
      mkMesh(gIco(0.16, 0), 0xc8743c, 0, 0, 0, arm, 0, CLOTH_OPTS);
      mkMesh(gCyl(0.1, 0.085, 0.38, 5), 0x8a4826, d * 0.03, -0.24, 0.04, arm, em, CLOTH_OPTS);
      for (let cIdx = -1; cIdx <= 1; cIdx++) {
        const claw = mkMesh(gCone(0.028, 0.18, 4), accentCol, d * 0.04 + cIdx * 0.04, -0.5, 0.08, arm, 0x663000, { tex: 'none' });
        claw.rotation.x = Math.PI * 0.86;
      }
      arms.push(arm);
    }
    lLeg = legs[0];
    rLeg = legs[1];
    lArm = arms[0];
    rArm = arms[1];
  } else if (groupId === 'golem') {
    // 🗿 Ancient Stone Colossus — blocky boulder torso, glowing chest rune, pillar limbs & slam fists
    const torso = mkMesh(gBox(0.76, 0.64, 0.52), 0x425666, 0, 0.68, 0, m, em, bodyOpts);
    torso.scale.set(1.06, 1.0, 1.0);
    mkMesh(gBox(0.62, 0.48, 0.6), 0x2a3742, 0, 0.68, 0.02, m, 0, { tex: 'none' });
    mkMesh(gOcta(0.15, 0), 0x68eeff, 0, 0.72, 0.31, m, 0x16a8d0, { tex: 'none' });
    mkMesh(gBox(0.68, 0.12, 0.46), 0xffc84a, 0, 0.36, 0, m, 0x664800, METAL_GOLD);

    head = grp(m, 0, 1.06, 0.02);
    mkMesh(gBox(0.42, 0.32, 0.38), 0x4a6072, 0, 0.14, 0, head, em, { tex: 'none' });
    mkMesh(gBox(0.32, 0.08, 0.06), 0x72f4ff, 0, 0.15, 0.19, head, 0x20b8e8, { tex: 'none' });
    for (const d of [-1, 1]) {
      mkMesh(gDodeca(0.12, 0), 0x2e3c48, d * 0.24, 0.26, -0.02, head, 0, { tex: 'none' });
    }

    const legs: THREE.Group[] = [];
    const arms: THREE.Group[] = [];
    for (const d of [-1, 1]) {
      const leg = grp(m, d * 0.22, 0.36, 0);
      mkMesh(gBox(0.22, 0.34, 0.24), 0x354654, 0, -0.17, 0, leg, 0, { tex: 'none' });
      mkMesh(gBox(0.27, 0.1, 0.32), 0x232e38, 0, -0.32, 0.03, leg, 0, { tex: 'none' });
      legs.push(leg);

      const arm = grp(m, d * 0.54, 0.88, 0.02);
      mkMesh(gDodeca(0.22, 0), 0x526b80, 0, 0.04, 0, arm, em, { tex: 'none' });
      mkMesh(gBox(0.24, 0.44, 0.26), 0x384b5a, d * 0.05, -0.32, 0.04, arm, 0, { tex: 'none' });
      mkMesh(gBox(0.18, 0.12, 0.18), 0x72f4ff, d * 0.05, -0.46, 0.08, arm, 0x16a8d0, { tex: 'none' });
      arms.push(arm);
    }
    lLeg = legs[0];
    rLeg = legs[1];
    lArm = arms[0];
    rArm = arms[1];
  } else if (groupId === 'inferno') {
    // 🔥 Infernal Magma Fiend — jagged volcanic obsidian armor with glowing magma core & fire horns
    const torso = mkMesh(gDodeca(0.38, 0), 0x34191c, 0, 0.68, 0, m, em, bodyOpts);
    torso.scale.set(1.14, 1.15, 0.92);
    mkMesh(gIco(0.26, 0), 0xff5418, 0, 0.68, 0.09, m, 0xff3800, { tex: 'none' });
    mkMesh(gOcta(0.12, 0), 0xffb830, 0, 0.72, 0.32, m, 0xff7000, { tex: 'none' });
    for (let s = 0; s < 3; s++) {
      const sp = mkMesh(gCone(0.075, 0.24 - s * 0.03, 4), 0xff6e24, 0, 0.88 - s * 0.18, -0.3, m, 0xcc2800, { tex: 'none' });
      sp.rotation.x = -Math.PI * 0.42;
    }

    tail = grp(m, 0, 0.38, -0.26);
    const fTail = mkMesh(gCone(0.09, 0.54, 5), 0xff5a18, 0, -0.04, -0.14, tail, 0xc82400, { tex: 'none' });
    fTail.rotation.x = -Math.PI * 0.58;

    head = grp(m, 0, 1.0, 0.05);
    mkMesh(gDodeca(0.28, 0), 0x2e1518, 0, 0.15, 0.02, head, em, { tex: 'none' });
    mkMesh(gBox(0.26, 0.11, 0.2), 0xff5e1c, 0, 0.03, 0.18, head, 0xd03000, { tex: 'none' });
    for (const d of [-1, 1]) {
      mkMesh(gCone(0.11, 0.5, 4), 0xff7e28, d * 0.24, 0.44, -0.02, head, 0xd03800, { tex: 'none' }).rotation.z = -d * 0.32;
      mkMesh(gOcta(0.062, 0), 0xffe048, d * 0.12, 0.18, 0.24, head, 0xff9800, { tex: 'none' });
    }

    const legs: THREE.Group[] = [];
    const arms: THREE.Group[] = [];
    for (const d of [-1, 1]) {
      const leg = grp(m, d * 0.17, 0.39, 0);
      mkMesh(gBox(0.17, 0.36, 0.19), 0x2b1417, 0, -0.18, 0, leg, 0, { tex: 'none' });
      mkMesh(gBox(0.2, 0.09, 0.26), 0x1b0b0e, 0, -0.34, 0.04, leg, 0, { tex: 'none' });
      legs.push(leg);

      const arm = grp(m, d * 0.44, 0.88, 0.02);
      mkMesh(gBox(0.24, 0.24, 0.24), 0x3b1a1e, 0, 0.04, 0, arm, 0, { tex: 'none' }).rotation.z = -d * 0.24;
      mkMesh(gCone(0.09, 0.28, 4), 0xff6e24, d * 0.04, 0.22, 0, arm, 0xc82800, { tex: 'none' });
      mkMesh(gBox(0.18, 0.36, 0.18), 0x2e1518, d * 0.04, -0.24, 0.04, arm, 0, { tex: 'none' });
      mkMesh(gIco(0.13, 0), 0xff741c, d * 0.05, -0.44, 0.08, arm, 0xff3a00, { tex: 'none' });
      arms.push(arm);
    }
    lLeg = legs[0];
    rLeg = legs[1];
    lArm = arms[0];
    rArm = arms[1];
  } else if (groupId === 'wraith') {
    // 👻 Shadow Mist Wraith — floating tapered phantom cloak (no legs), scythe arms & orbiting wisps
    const torso = mkMesh(gCyl(0.26, 0.07, 0.82, 6), 0x451f6e, 0, 0.62, 0, m, em, bodyOpts);
    torso.scale.set(1.1, 1.0, 0.9);
    mkMesh(gCyl(0.29, 0.14, 0.46, 6), 0x240f3d, 0, 0.74, 0.03, m, 0x160726, CLOTH_OPTS);
    mkMesh(gOcta(0.11, 0), 0x6cffda, 0, 0.78, 0.24, m, 0x18c498, { tex: 'none' });

    head = grp(m, 0, 1.02, 0.04);
    mkMesh(gCone(0.3, 0.44, 6), 0x2d134d, 0, 0.18, -0.02, head, em, CLOTH_OPTS).rotation.x = -0.18;
    mkMesh(gIco(0.19, 0), 0x130622, 0, 0.1, 0.06, head, 0, { tex: 'none' });
    for (const d of [-1, 1]) {
      mkMesh(gOcta(0.058, 0), 0x6cffda, d * 0.09, 0.12, 0.21, head, 0x20e0b0, { tex: 'none' });
      mkMesh(gCone(0.06, 0.34, 4), 0xc07aff, d * 0.19, 0.38, -0.02, head, 0x7a28d0, { tex: 'none' }).rotation.z = -d * 0.35;
    }

    const arms: THREE.Group[] = [];
    for (const d of [-1, 1]) {
      const arm = grp(m, d * 0.36, 0.84, 0.04);
      mkMesh(gCyl(0.08, 0.05, 0.4, 5), 0x451f6e, d * 0.04, -0.18, 0.04, arm, em, CLOTH_OPTS);
      const blade = mkMesh(gCone(0.07, 0.46, 4), 0xc07aff, d * 0.06, -0.44, 0.16, arm, 0x7020c8, { tex: 'none' });
      blade.rotation.x = Math.PI * 0.68;
      arms.push(arm);
    }
    lArm = arms[0];
    rArm = arms[1];

    // Floating phantom wisps ring around back
    auraRing = grp(m, 0, 0.86, -0.18);
    for (let k = 0; k < 3; k++) {
      const wa = (k / 3) * Math.PI * 2;
      mkMesh(gOcta(0.08, 0), 0x6cffda, Math.cos(wa) * 0.42, Math.sin(wa) * 0.42, 0, auraRing, 0x20d8a8, { tex: 'none' });
    }
  } else if (groupId === 'raptor') {
    // 🦅 Sky Gale Raptor — sleek feathered warrior with hooked golden beak, crest plumes & wide wings
    const torso = mkMesh(gCyl(0.28, 0.2, 0.56, 6), 0x1f6e64, 0, 0.66, 0, m, em, bodyOpts);
    torso.scale.set(1.1, 1.0, 0.88);
    mkMesh(gBox(0.4, 0.22, 0.32), 0xd4a448, 0, 0.78, 0.12, m, 0x5c4200, METAL_GOLD);
    mkMesh(gOcta(0.095, 0), 0x62ffe0, 0, 0.78, 0.29, m, 0x18b896, { tex: 'none' });

    tail = grp(m, 0, 0.42, -0.22);
    for (const d of [-0.25, 0, 0.25]) {
      const plume = mkMesh(gBox(0.11, 0.04, 0.42), 0x4ae0bd, d * 0.25, 0, -0.18, tail, 0x107058, CLOTH_OPTS);
      plume.rotation.y = d;
      plume.rotation.x = 0.22;
    }

    head = grp(m, 0, 0.96, 0.06);
    mkMesh(gDodeca(0.26, 0), 0x2a8a7e, 0, 0.14, 0, head, em, CLOTH_OPTS);
    const beak = mkMesh(gCone(0.1, 0.28, 4), 0xffd24a, 0, 0.1, 0.3, head, 0x775500, METAL_GOLD);
    beak.rotation.x = Math.PI * 0.48;
    for (const d of [-1, 1]) {
      mkMesh(gCone(0.09, 0.4, 4), 0xf2e4bc, d * 0.17, 0.38, -0.06, head, 0, CLOTH_OPTS).rotation.z = -d * 0.34;
      mkMesh(gOcta(0.055, 0), 0xffe468, d * 0.11, 0.18, 0.22, head, 0xaa8000, { tex: 'none' });
    }

    const legs: THREE.Group[] = [];
    const arms: THREE.Group[] = [];
    const wings: THREE.Group[] = [];
    for (const d of [-1, 1]) {
      const leg = grp(m, d * 0.15, 0.4, 0);
      mkMesh(gCyl(0.09, 0.06, 0.36, 5), 0xd4a448, 0, -0.18, 0, leg, 0x553d00, METAL_GOLD);
      mkMesh(gCone(0.06, 0.15, 4), 0x20262b, 0, -0.34, 0.09, leg, 0, METAL_STEEL).rotation.x = Math.PI * 0.45;
      legs.push(leg);

      const arm = grp(m, d * 0.35, 0.84, 0.06);
      mkMesh(gCyl(0.08, 0.06, 0.34, 5), 0x257c71, d * 0.03, -0.17, 0.03, arm, em, CLOTH_OPTS);
      mkMesh(gCone(0.055, 0.16, 4), 0xffd24a, d * 0.04, -0.38, 0.06, arm, 0x664400, METAL_GOLD).rotation.x = Math.PI * 0.9;
      arms.push(arm);

      const wg = grp(m, d * 0.22, 0.84, -0.16);
      for (let f = 0; f < 3; f++) {
        const feather = mkMesh(
          gBox(0.62 - f * 0.1, 0.05, 0.18 - f * 0.02),
          f === 0 ? 0x66f5cc : 0x25947e,
          d * (0.28 - f * 0.05),
          0.04 - f * 0.09,
          -0.02,
          wg,
          0x106852,
          CLOTH_OPTS
        );
        feather.rotation.z = d * (0.42 - f * 0.16);
        feather.rotation.y = -d * 0.28;
      }
      wings.push(wg);
    }
    lLeg = legs[0];
    rLeg = legs[1];
    lArm = arms[0];
    rArm = arms[1];
    lWing = wings[0];
    rWing = wings[1];
  } else {
    // 🐉 Abyssal Crystal Wyrm — armored dragonkin with chest plate, snout, antlers, dorsal spines & dragon wings
    const torso = mkMesh(gCyl(0.32, 0.25, 0.62, 6), 0x482068, 0, 0.66, 0, m, em, bodyOpts);
    torso.scale.set(1.18, 1.0, 0.92);
    mkMesh(gBox(0.38, 0.44, 0.16), 0xd8a02a, 0, 0.68, 0.24, m, 0x5c3c00, METAL_GOLD);
    mkMesh(gOcta(0.11, 0), 0xff4690, 0, 0.72, 0.34, m, 0xc81860, { tex: 'none' });
    for (let s = 0; s < 3; s++) {
      const sp = mkMesh(gCone(0.06, 0.22 - s * 0.025, 4), 0xffd24a, 0, 0.86 - s * 0.17, -0.26, m, 0x775500, METAL_GOLD);
      sp.rotation.x = -Math.PI * 0.42;
    }

    tail = grp(m, 0, 0.38, -0.24);
    for (let k = 0; k < 3; k++) {
      const seg = mkMesh(gCone(0.1 - k * 0.02, 0.22, 5), 0x5c2b84, 0, -0.02 - k * 0.05, -0.08 - k * 0.15, tail, em, CLOTH_OPTS);
      seg.rotation.x = -Math.PI * 0.48;
    }

    head = grp(m, 0, 0.98, 0.08);
    mkMesh(gDodeca(0.28, 0), 0x58287e, 0, 0.14, 0.02, head, em, CLOTH_OPTS);
    mkMesh(gBox(0.24, 0.16, 0.3), 0x6c3599, 0, 0.06, 0.24, head, em, CLOTH_OPTS);
    for (const d of [-1, 1]) {
      mkMesh(gCone(0.032, 0.1, 4), 0xf8f0dc, d * 0.08, -0.03, 0.36, head, 0, { tex: 'none' }).rotation.x = Math.PI;
      mkMesh(gCone(0.095, 0.48, 5), 0xffd24a, d * 0.18, 0.42, -0.06, head, 0x775500, METAL_GOLD).rotation.z = -d * 0.28;
      mkMesh(gOcta(0.058, 0), 0xff4668, d * 0.12, 0.18, 0.26, head, 0xcc1030, { tex: 'none' });
    }

    const legs: THREE.Group[] = [];
    const arms: THREE.Group[] = [];
    const wings: THREE.Group[] = [];
    for (const d of [-1, 1]) {
      const leg = grp(m, d * 0.16, 0.4, 0);
      mkMesh(gCyl(0.11, 0.09, 0.38, 5), 0x3b1858, 0, -0.19, 0, leg, 0, CLOTH_OPTS);
      mkMesh(gBox(0.2, 0.09, 0.27), 0xd8a02a, 0, -0.35, 0.04, leg, 0x5c3c00, METAL_GOLD);
      legs.push(leg);

      const arm = grp(m, d * 0.4, 0.86, 0.03);
      mkMesh(gBox(0.22, 0.16, 0.24), 0xd8a02a, 0, 0.02, 0, arm, 0x5c3c00, METAL_GOLD).rotation.z = -d * 0.22;
      mkMesh(gCyl(0.085, 0.072, 0.36, 5), 0x58287e, d * 0.03, -0.22, 0.04, arm, em, CLOTH_OPTS);
      mkMesh(gCone(0.055, 0.16, 4), 0xffd24a, d * 0.04, -0.44, 0.07, arm, 0x775500, METAL_GOLD).rotation.x = Math.PI * 0.88;
      arms.push(arm);

      const wg = grp(m, d * 0.24, 0.84, -0.18);
      const wingMem = mkMesh(gBox(0.64, 0.045, 0.3), 0x8636cc, d * 0.3, 0, 0, wg, 0x401070, CLOTH_OPTS);
      wingMem.rotation.z = d * 0.42;
      wingMem.rotation.y = -d * 0.32;
      const wingRib = mkMesh(gBox(0.66, 0.04, 0.055), 0xffd24a, d * 0.3, 0.055, 0.13, wg, 0x775500, METAL_GOLD);
      wingRib.rotation.z = d * 0.42;
      wingRib.rotation.y = -d * 0.32;
      wings.push(wg);
    }
    lLeg = legs[0];
    rLeg = legs[1];
    lArm = arms[0];
    rArm = arms[1];
    lWing = wings[0];
    rWing = wings[1];
  }

  // Elite crown & high-level / Boss radiant back halo
  if (isElite || isBoss) {
    const crownTarget = head || m;
    const crownY = head ? 0.45 : 1.38;
    const crest = mkMesh(gTorus(isBoss ? 0.3 : 0.24, 0.03, 4, 8), 0xffd24a, 0, crownY, -0.06, crownTarget, 0xaa7700, METAL_GOLD);
    crest.rotation.x = Math.PI * 0.2;
  }

  if ((isBoss || powerTier >= 2) && !auraRing) {
    auraRing = grp(m, 0, 0.88, -0.26);
    const ringCol = isBoss ? 0xffd24a : groupColor;
    const ring = mkMesh(gTorus(isBoss ? 0.54 : 0.42, 0.028, 4, 12), ringCol, 0, 0, 0, auraRing, ringCol, { tex: 'none' });
    ring.rotation.x = Math.PI * 0.06;
    const nodes = isBoss ? 6 : 4;
    for (let k = 0; k < nodes; k++) {
      const wa = (k / nodes) * Math.PI * 2;
      const r = isBoss ? 0.54 : 0.42;
      mkMesh(gOcta(0.062, 0), accentCol, Math.cos(wa) * r, Math.sin(wa) * r, 0, auraRing, accentCol, { tex: 'none' });
    }
  }

  // Subtle color tint harmony on body/limbs only when non-boss custom tint needed while keeping children[0] unique
  void col;
  void darkCol;

  m.userData.anim = {
    kind: groupId,
    head,
    lArm,
    rArm,
    lLeg,
    rLeg,
    tail,
    lWing,
    rWing,
    auraRing,
  };

  const blob = createBlobShadow(isBoss ? 0.94 : isElite ? 0.82 : 0.72);
  m.add(blob);

  m.traverse((o) => {
    if ((o as THREE.Mesh).isMesh) {
      const mesh = o as THREE.Mesh;
      const mat = mesh.material as THREE.MeshStandardMaterial | undefined;
      mesh.receiveShadow = false;
      mesh.castShadow = Boolean(mat && !mat.transparent && !mat.polygonOffset && !mesh.userData?.noHit);
    }
  });
  return m;
}
