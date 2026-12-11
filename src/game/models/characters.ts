import * as THREE from 'three';
import { LN, TA, TC } from '../constants';
import {
  createBlobShadow,
  dimColor,
  gBox,
  gCone,
  gCyl,
  gGourd,
  gSph,
  gTorus,
  grp,
  mkMesh,
} from '../materials';
import type { AvatarRig } from '../../types/game';

const pick = <T,>(a: T[]): T => a[(Math.random() * a.length) | 0];

const tierOf = (h: AvatarRig) => Math.max(h.w, h.a);

const CLOTH_OPTS = { tex: 'none' as const, roughness: 0.72, metalness: 0.04 };
const SKIN_OPTS = { tex: 'none' as const, roughness: 0.64, metalness: 0.02 };
const HAIR_OPTS = { tex: 'none' as const, roughness: 0.56, metalness: 0.08 };
const METAL_GOLD = { tex: 'none' as const, roughness: 0.22, metalness: 0.86 };
const METAL_STEEL = { tex: 'none' as const, roughness: 0.2, metalness: 0.88 };

function buildCape(bd: THREE.Group, isMaster: boolean, f: number, tier: number): THREE.Group {
  const o = isMaster ? 0x9e162a : tier >= 3 ? 0x203a6c : 0x157d70;
  const lin = isMaster ? 0x520a16 : tier >= 3 ? 0x101e3c : 0x0b423c;
  const tr = isMaster || tier >= 3 ? 0xffd23a : 0xe4edf5;
  const te = isMaster || tier >= 3 ? 0x7a5900 : 0x3a4d5c;
  const w = f ? 0.42 : 0.54;
  const L = isMaster ? 0.42 : 0.32;

  const pv = grp(bd, 0, 0.98, f ? -0.15 : -0.19);
  pv.rotation.x = 0.1;

  mkMesh(gBox(w, 0.34, 0.028), o, 0, -0.17, 0, pv, 0, CLOTH_OPTS);
  mkMesh(gBox(w * 0.82, 0.3, 0.012), lin, 0, -0.17, 0.02, pv, 0, CLOTH_OPTS);
  for (const s of [-1, 1]) {
    mkMesh(gBox(0.028, 0.34, 0.038), tr, s * (w / 2), -0.17, 0, pv, te, METAL_GOLD);
  }
  mkMesh(gBox(w, 0.04, 0.044), tr, 0, 0, 0, pv, te, METAL_GOLD);

  const p2 = grp(pv, 0, -0.34, 0);
  p2.rotation.x = 0.14;
  mkMesh(gBox(w * 1.14, L, 0.028), o, 0, -L / 2, 0, p2, 0, CLOTH_OPTS);
  mkMesh(gBox(w * 0.94, L - 0.04, 0.012), lin, 0, -L / 2, 0.02, p2, 0, CLOTH_OPTS);
  for (const s of [-1, 1]) {
    mkMesh(gBox(0.028, L, 0.038), tr, s * w * 0.57, -L / 2, 0, p2, te, METAL_GOLD);
  }
  mkMesh(gBox(w * 1.16, 0.035, 0.044), tr, 0, -L, 0, p2, te, METAL_GOLD);

  if (isMaster) {
    const e = mkMesh(gBox(0.12, 0.12, 0.024), tr, 0, -0.2, -0.024, pv, te, METAL_GOLD);
    e.rotation.z = Math.PI / 4;
    mkMesh(gBox(0.64, 0.075, 0.4), 0xf6f0de, 0, 0.99, 0, bd, 0, CLOTH_OPTS);
    for (const s of [-1, 1]) {
      mkMesh(gSph(0.038, 8, 6), tr, s * 0.18, -L - 0.06, 0, p2, te, METAL_GOLD);
    }
  } else {
    const e = mkMesh(gCyl(0.06, 0.06, 0.022, 12), tr, 0, -0.2, -0.024, pv, te, METAL_GOLD);
    e.rotation.x = Math.PI / 2;
    mkMesh(gBox(w * 0.9, 0.025, 0.038), tr, 0, -0.1, -0.024, pv, te, METAL_GOLD);
    mkMesh(gBox(0.46, 0.05, 0.34), lin, 0, 0.985, 0, bd, 0, CLOTH_OPTS);
  }

  // Front cloak clasp jewel
  mkMesh(
    gSph(0.042, 8, 6),
    isMaster ? 0xffd23a : 0x7ee8ff,
    0,
    0.95,
    f ? 0.16 : 0.2,
    bd,
    isMaster ? 0xaa7700 : 0x2080a0,
    { tex: 'none', roughness: 0.18, metalness: 0.3 }
  );
  bd.userData.cp = pv;
  return pv;
}

function buildLineageWeapon(h: AvatarRig, sw: THREE.Group, wc: number): void {
  const ln = h.master ? 0 : (h.ln ?? -1);
  const plus = h.plus || 0;
  const em = ln >= 0 ? dimColor(LN[ln]?.c ?? wc) : dimColor(wc);

  if (ln === 1) {
    // สายกายา: Heavy Dragon Crescent Halberd / Battle Axe
    mkMesh(gCyl(0.024, 0.028, 1.06, 8), 0x4e2d18, 0, 0.38, 0, sw, 0, { tex: 'none', roughness: 0.65 });
    mkMesh(gCyl(0.034, 0.034, 0.06, 8), 0xd9b860, 0, 0.04, 0, sw, 0x553d00, METAL_GOLD);
    mkMesh(gCone(0.048, 0.24, 6), 0xdce4ec, 0, 0.98, 0, sw, em, METAL_STEEL);
    // Crescent blade head
    const blade = mkMesh(gBox(0.24, 0.32, 0.026), wc, 0.12, 0.72, 0, sw, em, METAL_STEEL);
    blade.rotation.z = -0.18;
    mkMesh(gBox(0.16, 0.06, 0.036), 0xffd23a, 0.05, 0.72, 0, sw, 0x664400, METAL_GOLD);
    mkMesh(gCone(0.045, 0.12, 4), 0xd9b860, -0.07, 0.72, 0, sw, 0x553d00, METAL_GOLD).rotation.z = Math.PI / 2;
  } else if (ln === 2) {
    // สายธาตุ: Five-Element Arcane Lotus Staff with floating crystal core
    mkMesh(gCyl(0.022, 0.026, 0.96, 8), 0x5a3668, 0, 0.34, 0, sw, 0, { tex: 'none', roughness: 0.55 });
    mkMesh(gCyl(0.055, 0.032, 0.08, 8), 0xffd23a, 0, 0.82, 0, sw, 0x664400, METAL_GOLD);
    // Prongs cradling crystal
    for (const s of [-1, 1]) {
      const prong = mkMesh(gBox(0.024, 0.16, 0.024), 0xffd23a, s * 0.065, 0.9, 0, sw, 0x664400, METAL_GOLD);
      prong.rotation.z = -s * 0.3;
    }
    const orb = mkMesh(gSph(0.082, 12, 10), 0x4aa8ff, 0, 0.96, 0, sw, 0x2680ee, {
      tex: 'none',
      roughness: 0.15,
      metalness: 0.25,
    });
    orb.castShadow = false;
    const ring = mkMesh(gTorus(0.115, 0.012, 6, 18), 0x80e8ff, 0, 0.96, 0, sw, 0x40b8ff, { tex: 'none' });
    ring.rotation.x = Math.PI * 0.35;
  } else if (ln === 3) {
    // สายโอสถ: Jade Alchemy Gourd Staff with LatheGeometry gourd & glowing elixir mist
    mkMesh(gCyl(0.022, 0.025, 0.92, 8), 0x2e6e58, 0, 0.32, 0, sw, 0, { tex: 'none', roughness: 0.45 });
    mkMesh(gCyl(0.034, 0.034, 0.05, 8), 0xffd23a, 0, 0.78, 0, sw, 0x664400, METAL_GOLD);
    mkMesh(gGourd(0.88), 0xd9a830, 0, 0.79, 0, sw, 0x553800, METAL_GOLD);
    mkMesh(gBox(0.14, 0.028, 0.04), 0xd93a5a, 0, 0.92, 0, sw, 0x601020, CLOTH_OPTS);
    mkMesh(gSph(0.045, 8, 6), 0xff8ad8, 0, 1.09, 0, sw, 0xe048a8, {
      tex: 'none',
      transparent: true,
      opacity: 0.82,
      unique: true,
    });
  } else if (ln === 4) {
    // สายค่ายกล: Runic Repeating Spirit Bow
    mkMesh(gCyl(0.022, 0.022, 0.18, 6), 0x5a3a1a, 0, 0.06, 0, sw, 0, { tex: 'none' });
    const bowFrame = mkMesh(gTorus(0.36, 0.028, 8, 18, Math.PI * 1.15), 0xd99f26, 0, 0.36, 0.08, sw, 0x664400, METAL_GOLD);
    bowFrame.rotation.z = -Math.PI * 0.575;
    bowFrame.rotation.y = Math.PI * 0.5;
    // Glowing rune bolt & bowstring
    mkMesh(gCyl(0.012, 0.012, 0.55, 6), 0xffcf55, 0, 0.36, -0.04, sw, 0xffaa00, { tex: 'none' });
    const bolt = mkMesh(gCyl(0.014, 0.014, 0.52, 6), 0xffb830, 0, 0.36, 0.2, sw, 0xe08010, { tex: 'none' });
    bolt.rotation.x = Math.PI / 2;
    mkMesh(gCone(0.038, 0.1, 4), 0xffe880, 0, 0.36, 0.48, sw, 0xffcc20, METAL_GOLD).rotation.x = Math.PI / 2;
  } else if (ln === 0) {
    // สายกระบี่ (or Master): Ornate Xianxia Spirit Sword with fuller + tassel
    mkMesh(gBox(0.072, 0.84, 0.026), wc, 0, 0.49, 0, sw, em, METAL_STEEL);
    mkMesh(gBox(0.024, 0.72, 0.032), 0xffd23a, 0, 0.46, 0, sw, 0x664400, METAL_GOLD);
    mkMesh(gCone(0.052, 0.15, 4), wc, 0, 0.97, 0, sw, em, METAL_STEEL);
    // Winged lotus crossguard
    mkMesh(gBox(0.26, 0.048, 0.076), 0xe0bd56, 0, 0.06, 0, sw, 0x664400, METAL_GOLD);
    mkMesh(gSph(0.036, 8, 6), 0x40e8ff, 0, 0.06, 0.035, sw, 0x1090b0, { tex: 'none' });
    mkMesh(gCyl(0.024, 0.024, 0.15, 6), 0x4a2f1a, 0, -0.04, 0, sw, 0, { tex: 'none' });
    mkMesh(gBox(0.028, 0.14, 0.028), 0xc92c3e, 0, -0.15, 0, sw, 0x4a0c14, CLOTH_OPTS);
  } else {
    // Unawakened training sword
    mkMesh(gBox(0.064, 0.72, 0.026), 0x9aa4b0, 0, 0.42, 0, sw, 0, METAL_STEEL);
    mkMesh(gCone(0.044, 0.12, 4), 0x9aa4b0, 0, 0.84, 0, sw, 0, METAL_STEEL);
    mkMesh(gBox(0.2, 0.042, 0.065), 0x8b6b3d, 0, 0.05, 0, sw, 0, { tex: 'none' });
    mkMesh(gCyl(0.022, 0.022, 0.13, 6), 0x4a2f1a, 0, -0.04, 0, sw, 0, { tex: 'none' });
  }

  if (plus > 0) {
    const auraCol = ln >= 0 ? (LN[ln]?.c ?? wc) : wc;
    const o = mkMesh(
      gSph(0.088 + 0.022 * plus, 10, 8),
      auraCol,
      0,
      ln === 4 ? 0.42 : 0.88,
      ln === 4 ? 0.3 : 0,
      sw,
      auraCol,
      { transparent: true, opacity: 0.45, depthWrite: false, tex: 'none', unique: true }
    );
    o.castShadow = false;
  }
}

/**
 * High-detail stylized Xianxia Disciple / Master rig.
 */
export function dressAvatar(h: AvatarRig): void {
  const g = h.grp;
  while (g.children.length) g.remove(g.children[0]);

  const bd = grp(g);
  const f = h.g;
  const SKN = f ? 0xffdfc0 : 0xebb98e;
  const t = tierOf(h);
  const ac = TA[h.a] ?? TA[0];
  const wc = TC[h.w] ?? TC[0];
  const ae = h.a >= 2 ? dimColor(TC[h.a]) : 0;
  const trimCol = t >= 3 ? 0xffd23a : t >= 1 ? 0xdde2ea : 0x9a7545;
  const trimEm = t >= 3 ? 0x664400 : 0;
  const trimOpts = t >= 3 ? METAL_GOLD : t >= 1 ? METAL_STEEL : { tex: 'none' as const, roughness: 0.4, metalness: 0.3 };

  // Outer layered martial robe + crisp silk inner robe
  mkMesh(gBox(f ? 0.36 : 0.48, 0.5, f ? 0.26 : 0.34), ac, 0, 0.7, 0, bd, ae, CLOTH_OPTS);
  mkMesh(gBox(f ? 0.24 : 0.3, 0.44, f ? 0.276 : 0.356), 0xf8f1e2, 0, 0.72, 0.01, bd, 0, CLOTH_OPTS);

  // Crossed Xianxia V-lapel collar
  for (const s of [-1, 1]) {
    const lapel = mkMesh(
      gBox(0.048, 0.26, 0.022),
      trimCol,
      s * 0.04,
      0.81,
      f ? 0.144 : 0.184,
      bd,
      trimEm,
      trimOpts
    );
    lapel.rotation.z = s * 0.42;
  }

  // Tier 2+ Chest Armor Plastron
  if (t >= 2) {
    mkMesh(gBox(f ? 0.24 : 0.32, 0.18, 0.03), trimCol, 0, 0.82, f ? 0.14 : 0.18, bd, trimEm, trimOpts);
    mkMesh(gSph(0.04, 8, 6), wc, 0, 0.82, f ? 0.16 : 0.2, bd, dimColor(wc), { tex: 'none', roughness: 0.2 });
  }

  // Flowing skirt / martial waist pleats with layered trim
  if (f) {
    mkMesh(gCyl(0.19, 0.28, 0.28, 12), ac, 0, 0.42, 0, bd, ae, CLOTH_OPTS);
    mkMesh(gCyl(0.16, 0.23, 0.26, 10), 0xf8f1e2, 0, 0.41, 0.028, bd, 0, CLOTH_OPTS);
    mkMesh(gCyl(0.275, 0.285, 0.032, 12), trimCol, 0, 0.29, 0, bd, trimEm, trimOpts);
  } else {
    mkMesh(gCyl(0.22, 0.27, 0.2, 10), ac, 0, 0.44, 0, bd, ae, CLOTH_OPTS);
    mkMesh(gCyl(0.265, 0.275, 0.03, 10), trimCol, 0, 0.35, 0, bd, trimEm, trimOpts);
  }

  // Waist sash + jade/gold buckle + hanging jade waist pendant
  mkMesh(gBox(f ? 0.39 : 0.51, 0.078, f ? 0.29 : 0.36), 0x3b2416, 0, 0.52, 0, bd, 0, CLOTH_OPTS);
  mkMesh(gBox(0.105, 0.074, 0.028), t >= 2 ? 0xffd23a : 0x5ae0b8, 0, 0.52, f ? 0.156 : 0.192, bd, t >= 2 ? 0x664400 : 0x1a6852, METAL_GOLD);
  // Hanging waist jade pendant
  mkMesh(gCyl(0.025, 0.025, 0.016, 8), 0x5ef0c0, -0.14, 0.42, f ? 0.14 : 0.17, bd, 0x1a7a5c, { tex: 'none' }).rotation.x = Math.PI / 2;
  mkMesh(gBox(0.018, 0.08, 0.015), 0xc82c38, -0.14, 0.35, f ? 0.14 : 0.17, bd, 0, CLOTH_OPTS);

  h.body = bd;
  h.leg = [];
  h.arm = [];
  for (const s of [-1, 1]) {
    const l = grp(bd, s * 0.11, 0.45, 0);
    mkMesh(gCyl(0.074, 0.066, 0.36, 8), 0x262e45, 0, -0.2, 0, l, 0, CLOTH_OPTS);
    // Boots with trim cuffs
    mkMesh(gBox(0.15, 0.12, 0.22), 0x331f12, 0, -0.41, 0.025, l, 0, CLOTH_OPTS);
    mkMesh(gBox(0.16, 0.036, 0.175), trimCol, 0, -0.34, 0, l, trimEm, trimOpts);
    h.leg.push(l);

    const r = grp(bd, s * (f ? 0.25 : 0.32), 0.93, 0);
    mkMesh(gCyl(0.062, 0.078, 0.34, 8), ac, 0, -0.17, 0, r, ae, CLOTH_OPTS);
    // Forearm bracer + sleeve cuff + hand
    if (t >= 1) {
      mkMesh(gCyl(0.072, 0.068, 0.12, 8), trimCol, 0, -0.26, 0, r, trimEm, trimOpts);
    }
    mkMesh(gCyl(0.08, 0.08, 0.044, 8), trimCol, 0, -0.32, 0, r, trimEm, trimOpts);
    mkMesh(gSph(0.07, 10, 8), SKN, 0, -0.37, 0, r, 0, SKIN_OPTS);

    // Tiered shoulder pauldrons
    if (t >= 2) {
      const pld = mkMesh(gBox(0.21, 0.085, 0.23), trimCol, s * 0.025, 0.045, 0, r, trimEm, trimOpts);
      pld.rotation.z = -s * 0.18;
      mkMesh(gSph(0.1, 10, 8), ac, 0, 0, 0, r, ae, CLOTH_OPTS);
    } else if (f) {
      mkMesh(gSph(0.095, 10, 8), ac, 0, 0, 0, r, ae, CLOTH_OPTS);
    } else {
      mkMesh(gBox(0.17, 0.11, 0.2), ac, 0, 0.02, 0, r, ae, CLOTH_OPTS);
    }
    h.arm.push(r);
  }

  // Head & expressive anime/chibi Xianxia face (clean forward offsets prevent Z-fighting)
  mkMesh(gSph(0.21, 16, 12), SKN, 0, 1.15, 0, bd, 0, SKIN_OPTS);
  for (const s of [-1, 1]) {
    mkMesh(gSph(0.042, 8, 6), SKN, s * 0.205, 1.14, 0, bd, 0, SKIN_OPTS);
    // Upper lash rim + sclera + expressive iris + crisp glint
    mkMesh(gBox(0.074, 0.015, 0.016), 0x1a120c, s * 0.072, 1.196, 0.194, bd, 0, HAIR_OPTS);
    mkMesh(gBox(0.068, 0.06, 0.015), 0xffffff, s * 0.072, 1.164, 0.191, bd, 0, { tex: 'none' });
    mkMesh(
      gBox(0.044, 0.052, 0.018),
      t >= 3 ? 0x1e6098 : f ? 0x26486e : 0x321d0e,
      s * 0.072,
      1.16,
      0.198,
      bd,
      t >= 3 ? 0x103050 : 0,
      { tex: 'none', roughness: 0.2 }
    );
    mkMesh(gBox(0.018, 0.02, 0.01), 0xffffff, s * 0.082, 1.176, 0.207, bd, 0xffffff, { tex: 'none' });
    // Eyebrow
    const br = mkMesh(gBox(0.084, 0.016, 0.015), f ? 0x5c2b14 : 0x201308, s * 0.074, 1.224, 0.188, bd, 0, HAIR_OPTS);
    br.rotation.z = f ? s * 0.14 : -s * 0.2;
    // Soft cheek blush
    mkMesh(gSph(0.025, 6, 5), 0xf69a88, s * 0.122, 1.1, 0.166, bd, 0, SKIN_OPTS);
  }
  mkMesh(gBox(0.028, 0.032, 0.028), f ? 0xf2c8a8 : 0xd8a070, 0, 1.132, 0.205, bd, 0, SKIN_OPTS);
  mkMesh(gBox(0.064, 0.015, 0.015), 0x944232, 0, 1.076, 0.199, bd, 0, SKIN_OPTS);

  // Cape
  h.cp = buildCape(bd, !!h.master, f, t);

  // Sculpted Hair with bangs & cheek-framing side-locks
  const hairCol = h.master ? (f ? 0x221814 : 0xe4e0d8) : f ? 0x5e2a14 : 0x24170d;
  // Rounded crown hair dome + back layer
  const hairCap = mkMesh(gSph(0.222, 14, 10), hairCol, 0, 1.21, -0.02, bd, 0, HAIR_OPTS);
  hairCap.scale.set(1.02, 0.85, 1.04);
  mkMesh(gBox(0.43, 0.2, 0.13), hairCol, 0, 1.18, -0.155, bd, 0, HAIR_OPTS);
  // Swept front bangs + cheek side-locks
  for (const s of [-1, 1]) {
    const bang = mkMesh(gBox(0.16, 0.095, 0.065), hairCol, s * 0.09, 1.31, 0.165, bd, 0, HAIR_OPTS);
    bang.rotation.z = -s * 0.24;
    bang.rotation.y = s * 0.22;
    const lock = mkMesh(gBox(0.055, 0.24, 0.08), hairCol, s * 0.195, 1.12, 0.065, bd, 0, HAIR_OPTS);
    lock.rotation.z = s * 0.08;
  }
  const centerBang = mkMesh(gCone(0.045, 0.11, 5), hairCol, 0, 1.28, 0.195, bd, 0, HAIR_OPTS);
  centerBang.rotation.x = Math.PI - 0.18;

  if (f) {
    // Long flowing back hair + top bun + glowing jade/gold hairpin + silk ribbon
    mkMesh(gBox(0.41, 0.46, 0.11), hairCol, 0, 0.96, -0.18, bd, 0, HAIR_OPTS);
    mkMesh(gSph(0.088, 10, 8), hairCol, 0, 1.39, -0.1, bd, 0, HAIR_OPTS);
    mkMesh(gCyl(0.012, 0.012, 0.3, 6), t >= 3 ? 0xffd23a : 0x62ecc2, 0, 1.4, -0.1, bd, t >= 3 ? 0x664400 : 0x1a8060, METAL_GOLD).rotation.z = 1.25;
    mkMesh(gBox(0.42, 0.045, 0.36), t >= 3 ? 0xffd23a : 0x4282a8, 0, 1.33, 0, bd, trimEm, CLOTH_OPTS);
  } else {
    // Martial topknot + Daoist crown/headband + trailing ribbons
    mkMesh(gCyl(0.068, 0.078, 0.13, 8), hairCol, 0, 1.41, -0.02, bd, 0, HAIR_OPTS);
    mkMesh(gBox(0.44, 0.052, 0.44), t >= 2 ? 0xffd23a : 0xb5651d, 0, 1.24, 0, bd, t >= 2 ? 0x664400 : 0, t >= 2 ? METAL_GOLD : CLOTH_OPTS);
    if (t >= 2 || h.master) {
      mkMesh(gCyl(0.08, 0.08, 0.09, 8), 0xffd23a, 0, 1.41, -0.02, bd, 0x775500, METAL_GOLD);
      mkMesh(gSph(0.032, 8, 6), 0x5eeeff, 0, 1.24, 0.225, bd, 0x1090b0, { tex: 'none' });
    }
    mkMesh(gBox(0.05, 0.18, 0.022), 0xb5651d, -0.08, 1.16, -0.225, bd, 0, CLOTH_OPTS);
  }

  // Lineage Spirit Weapon in right hand
  const sw = new THREE.Group();
  sw.position.set(0, -0.37, 0.02);
  h.arm[1].add(sw);
  h.sw = sw;
  buildLineageWeapon(h, sw, wc);

  // High-tier Ground Ring & Immortal Halo/Wings
  if (t >= 3) {
    const r = mkMesh(
      gTorus(2.2, 0.032, 6, 40),
      TC[t],
      0,
      0.08,
      0,
      g,
      TC[t],
      { transparent: true, opacity: 0.78, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, tex: 'none', unique: true }
    );
    r.rotation.x = Math.PI / 2;
    r.scale.setScalar(1.5);
    h.ring = r;
  } else {
    h.ring = null;
  }

  if (t === 4) {
    // Feathered Golden Immortal Wings (3 layered plumes each side)
    for (const s of [-1, 1]) {
      for (let k = 0; k < 3; k++) {
        const w = mkMesh(
          gBox(0.86 - k * 0.14, 0.055, 0.19 - k * 0.02),
          k === 0 ? 0xffea88 : 0xffd23a,
          s * (0.52 - k * 0.08),
          1.08 - k * 0.14,
          -0.23 - k * 0.02,
          bd,
          0xaa7810,
          { transparent: true, opacity: 0.88, roughness: 0.24, tex: 'none' }
        );
        w.rotation.z = s * (0.62 - k * 0.18);
        w.rotation.y = s * 0.36;
      }
    }
    const halo = mkMesh(gTorus(0.26, 0.026, 8, 28), 0xffee88, 0, 1.56, -0.1, bd, 0xffd23a, { tex: 'none' });
    halo.rotation.x = Math.PI * 0.12;
  }

  // Health bar + grounded soft contact shadow
  h.bar = mkMesh(gBox(0.8, 0.08, 0.08), 0x3ddc84, 0, 1.98, 0, g, 0x1a6a3a, { tex: 'none' });
  h.grp.traverse((o) => {
    if ((o as THREE.Mesh).isMesh) {
      o.castShadow = false;
      o.receiveShadow = false;
    }
  });
  h.blob = createBlobShadow(1.0);
  h.grp.add(h.blob);
}

export function buildVillagerMesh(wk: number, role: number, existingCount: number) {
  const g = new THREE.Group();
  const sk = pick([0xffd8b5, 0xf1c08e, 0xe0a878, 0xc68e5e, 0x9a6440]);
  const c = wk
    ? [0x4c8a48, 0xb5651d, 0x3a648a][role] || 0x5a7a4a
    : pick([0x8a3a2a, 0x5a7a4a, 0x3a5a7a, 0xb07a3a, 0x7a5a8a, 0xa8823f]);
  const pa = pick([0x4c4034, 0x3a3a4a, 0x6b5a3a, 0x4a3a2a, 0x2f3a2f]);
  const old = Math.random() < 0.18;
  const kid = !old && Math.random() < 0.12;
  const skirt = Math.random() < 0.38;
  const hc = old
    ? pick([0xd8d8d0, 0xbcbcb4])
    : pick([0x2a1a0e, 0x4a2f1a, 0x7a4a22, 0x1a1a1a, 0xa8823f]);

  const u: {
    leg: THREE.Group[];
    arm: THREE.Group[];
    cl: number;
    b: THREE.Group;
    hm: THREE.Group;
  } = { leg: [], arm: [], cl: c, b: new THREE.Group(), hm: new THREE.Group() };
  u.b = grp(g);

  for (const k of [-1, 1]) {
    const l = grp(u.b, k * 0.072, 0.22, 0);
    mkMesh(gCyl(0.048, 0.045, 0.21, 8), pa, 0, -0.11, 0, l, 0, CLOTH_OPTS);
    mkMesh(gBox(0.105, 0.055, 0.135), pick([0x3a2a1a, 0x4a2f1a, 0x5a3a1a]), 0, -0.2, 0.02, l, 0, CLOTH_OPTS);
    u.leg.push(l);

    const r = grp(u.b, k * 0.18, 0.46, 0);
    mkMesh(gCyl(0.038, 0.044, 0.21, 8), c, 0, -0.1, 0, r, 0, CLOTH_OPTS);
    mkMesh(gSph(0.04, 8, 6), sk, 0, -0.23, 0, r, 0, SKIN_OPTS);
    u.arm.push(r);
  }

  // Tunic + collar trim + belt + apron
  mkMesh(gBox(0.28, 0.28, 0.18), c, 0, 0.36, 0, u.b, 0, CLOTH_OPTS);
  mkMesh(gBox(0.16, 0.16, 0.19), 0xf0e4ca, 0, 0.41, 0.008, u.b, 0, CLOTH_OPTS);
  mkMesh(gBox(0.295, 0.036, 0.195), pick([0x4a2f1a, 0x6b4a2a, 0x2a1a0e]), 0, 0.25, 0, u.b, 0, CLOTH_OPTS);
  if (skirt) {
    mkMesh(gCyl(0.13, 0.195, 0.2, 10), pick([c, 0x6b3a3a, 0x4a5a3a, 0x5a4a6a]), 0, 0.16, 0, u.b, 0, CLOTH_OPTS);
  }
  if (Math.random() < 0.45) {
    mkMesh(gBox(0.17, 0.24, 0.015), pick([0xe8dcc0, 0xd8c8a0, 0xf2e6c8]), 0, 0.27, 0.098, u.b, 0, CLOTH_OPTS);
  }

  // Head + sculpted facial features
  mkMesh(gSph(0.125, 14, 10), sk, 0, 0.61, 0, u.b, 0, SKIN_OPTS);
  for (const s of [-1, 1]) {
    mkMesh(gBox(0.032, 0.01, 0.012), 0x1e140c, s * 0.045, 0.646, 0.12, u.b, 0, HAIR_OPTS);
    mkMesh(gBox(0.03, 0.032, 0.012), 0xffffff, s * 0.045, 0.628, 0.118, u.b, 0, { tex: 'none' });
    mkMesh(gBox(0.02, 0.026, 0.014), 0x221810, s * 0.045, 0.626, 0.122, u.b, 0, { tex: 'none' });
    mkMesh(gBox(0.008, 0.009, 0.008), 0xffffff, s * 0.05, 0.634, 0.128, u.b, 0xffffff, { tex: 'none' });
    mkMesh(gSph(0.02, 6, 5), 0xf0a088, s * 0.07, 0.59, 0.105, u.b, 0, SKIN_OPTS);
  }
  mkMesh(gBox(0.045, 0.012, 0.012), 0x7a3a2a, 0, 0.575, 0.122, u.b, 0, SKIN_OPTS);

  // Hats & hair styles
  const cap = () => {
    const dome = mkMesh(gSph(0.132, 10, 8), hc, 0, 0.66, -0.01, u.b, 0, HAIR_OPTS);
    dome.scale.set(1.02, 0.8, 1.04);
    mkMesh(gBox(0.25, 0.14, 0.07), hc, 0, 0.64, -0.095, u.b, 0, HAIR_OPTS);
  };
  const hs = wk && role === 0 ? 1 : old ? pick([0, 1, 5, 6]) : kid ? pick([3, 4, 5, 2]) : pick([0, 1, 2, 3, 4, 5]);
  if (hs === 0) {
    mkMesh(gCyl(0.2, 0.2, 0.022, 12), 0xd9b860, 0, 0.7, 0, u.b, 0, CLOTH_OPTS);
    mkMesh(gCyl(0.09, 0.11, 0.09, 10), 0xd9b860, 0, 0.75, 0, u.b, 0, CLOTH_OPTS);
    mkMesh(gCyl(0.112, 0.112, 0.025, 10), pick([0x8a3a2a, 0x3a5a7a, 0x5a7a4a]), 0, 0.725, 0, u.b, 0, CLOTH_OPTS);
  } else if (hs === 1) {
    // Classic Xianxia bamboo farmer hat
    mkMesh(gCone(0.24, 0.14, 14), 0xd9c07a, 0, 0.77, 0, u.b, 0, CLOTH_OPTS);
    mkMesh(gCyl(0.005, 0.005, 0.12, 4), 0x5a3a1a, 0, 0.6, 0.1, u.b, 0, CLOTH_OPTS);
  } else if (hs === 2) {
    const sc = pick([0xb03a2a, 0x3a6a8a, 0xd9a020, 0x7a5a8a, 0x5a7a4a]);
    const m = mkMesh(gSph(0.13, 10, 8), sc, 0, 0.66, -0.02, u.b, 0, CLOTH_OPTS);
    m.scale.set(1, 0.72, 1.02);
    mkMesh(gSph(0.035, 6, 5), sc, 0, 0.62, -0.13, u.b, 0, CLOTH_OPTS);
  } else if (hs === 3) {
    cap();
    mkMesh(gBox(0.08, 0.04, 0.04), hc, 0.06, 0.74, 0.06, u.b, 0, HAIR_OPTS);
  } else if (hs === 4) {
    cap();
    mkMesh(gSph(0.055, 8, 6), hc, 0, 0.76, -0.09, u.b, 0, HAIR_OPTS);
  } else if (hs === 5) {
    cap();
    mkMesh(gBox(0.24, 0.24, 0.06), hc, 0, 0.56, -0.1, u.b, 0, HAIR_OPTS);
    mkMesh(gBox(0.26, 0.03, 0.03), pick([0xb03a2a, 0xd9a020, 0xe8dcc0]), 0, 0.71, 0.03, u.b, 0, CLOTH_OPTS);
  } else {
    mkMesh(gBox(0.04, 0.06, 0.2), hc, 0.125, 0.62, -0.02, u.b, 0, HAIR_OPTS);
    mkMesh(gBox(0.04, 0.06, 0.2), hc, -0.125, 0.62, -0.02, u.b, 0, HAIR_OPTS);
  }

  if (!skirt && !kid && Math.random() < (old ? 0.7 : 0.25)) {
    mkMesh(gBox(0.15, 0.09, 0.05), hc, 0, 0.54, 0.1, u.b, 0, HAIR_OPTS);
  }
  if (old) u.b.rotation.x = 0.08;

  // Hammer / Tool
  const hm = (u.hm = grp(u.arm[1], 0, -0.2, 0));
  mkMesh(gBox(0.04, 0.04, 0.24), 0x7a4a22, 0, 0, 0.1, hm, 0, { tex: 'none' });
  mkMesh(gBox(0.1, 0.16, 0.09), 0x8899aa, 0, 0, 0.22, hm, 0, METAL_STEEL);

  const blob = createBlobShadow(0.52);
  g.add(blob);

  g.scale.setScalar(kid ? 0.49 : 0.685);
  return { g, u, existingCount };
}

/**
 * Zone-themed multi-part Boss models (4 unique bosses across the 4 demon zones).
 */
export function buildBossMesh(zoneIdx: number, zoneColor: number): THREE.Group {
  const b = new THREE.Group();
  const z = Math.min(3, zoneIdx);
  b.scale.setScalar(0.68 + z * 0.1);
  const bodyOpts = { ...CLOTH_OPTS, unique: true };

  if (z === 0) {
    // Cloud Spirit Ape King: Fur mane, golden tighten-crown, shoulder armor, spirit staff
    mkMesh(gSph(0.98, 14, 12), 0xeef3f8, 0, 0.08, 0, b, 0x182838, bodyOpts);
    mkMesh(gSph(0.72, 12, 10), 0xd4dfec, 0, 0.72, 0.18, b, 0, CLOTH_OPTS);
    // Fur collar mane
    const mane = mkMesh(gTorus(0.74, 0.18, 6, 16), 0xf8fbff, 0, 0.48, 0.06, b, 0x203548, CLOTH_OPTS);
    mane.rotation.x = Math.PI / 2;
    // Golden crown headband & chest belt
    const headband = mkMesh(gTorus(0.68, 0.065, 8, 22), 0xffd23a, 0, 0.98, 0.18, b, 0x886600, METAL_GOLD);
    headband.rotation.x = Math.PI / 2;
    mkMesh(gBox(1.5, 0.22, 0.95), 0x3a6494, 0, 0.1, 0.05, b, 0, CLOTH_OPTS);
    mkMesh(gBox(0.28, 0.24, 0.08), 0xffd23a, 0, 0.1, 0.52, b, 0x886600, METAL_GOLD);
    for (const d of [-1, 1]) {
      mkMesh(gCone(0.22, 0.65, 6), 0xffd23a, d * 0.46, 1.38, 0.1, b, 0x775500, METAL_GOLD).rotation.z = -d * 0.26;
      mkMesh(gSph(0.32, 10, 8), 0xd4dfec, d * 0.96, 0.35, 0.05, b, 0, CLOTH_OPTS);
      mkMesh(gSph(0.14, 8, 6), 0x40e8ff, d * 0.32, 0.78, 0.82, b, 0x10a0cc, { tex: 'none' });
    }
    // Golden Iron Cudgel held at side
    mkMesh(gCyl(0.085, 0.085, 2.2, 8), 0xa83228, 1.25, 0.55, 0.25, b, 0, CLOTH_OPTS);
    mkMesh(gCyl(0.11, 0.11, 0.32, 8), 0xffd23a, 1.25, 1.55, 0.25, b, 0x775500, METAL_GOLD);
    mkMesh(gCyl(0.11, 0.11, 0.32, 8), 0xffd23a, 1.25, -0.45, 0.25, b, 0x775500, METAL_GOLD);
  } else if (z === 1) {
    // Gale Tempest Garuda Demon: Feathered crest, golden beak, triple-tiered feathered wings, wind halo
    mkMesh(gCyl(0.65, 0.85, 1.5, 10), 0x26645c, 0, 0.12, 0, b, 0x0a302c, bodyOpts);
    mkMesh(gSph(0.68, 12, 10), 0x358278, 0, 1.0, 0.1, b, 0x104038, CLOTH_OPTS);
    // Golden curved eagle beak + crest
    const beak = mkMesh(gCone(0.2, 0.46, 5), 0xffd23a, 0, 0.96, 0.76, b, 0x886600, METAL_GOLD);
    beak.rotation.x = Math.PI * 0.48;
    mkMesh(gBox(0.7, 0.24, 0.55), 0xd9a85c, 0, 0.48, 0.32, b, 0x664400, METAL_GOLD);
    const windHalo = mkMesh(gTorus(1.18, 0.055, 8, 28), 0x80ffda, 0, 0.65, -0.35, b, 0x20b090, { tex: 'none' });
    windHalo.rotation.x = Math.PI * 0.08;
    for (const d of [-1, 1]) {
      for (let k = 0; k < 3; k++) {
        const wing = mkMesh(
          gBox(1.38 - k * 0.2, 0.11, 0.36 - k * 0.04),
          k === 0 ? 0x60e8c0 : 0x289a84,
          d * (1.02 - k * 0.1),
          0.62 - k * 0.2,
          -0.28,
          b,
          0x107058,
          CLOTH_OPTS
        );
        wing.rotation.z = d * (0.42 - k * 0.18);
        wing.rotation.y = -d * 0.32;
      }
      mkMesh(gCone(0.2, 0.82, 6), 0xf0e0b8, d * 0.42, 1.52, -0.05, b, 0, CLOTH_OPTS).rotation.z = -d * 0.35;
      mkMesh(gSph(0.13, 8, 6), 0xffe066, d * 0.28, 1.08, 0.68, b, 0xaa8000, { tex: 'none' });
    }
  } else if (z === 2) {
    // Abyssal Flame Titan: Cracked obsidian armor plates over blazing molten core
    mkMesh(new THREE.DodecahedronGeometry(1.12, 0), 0x2e1a1e, 0, 0.15, 0, b, 0x280600, { flatShading: true, tex: 'none', unique: true });
    mkMesh(gSph(0.76, 12, 10), 0xff5a12, 0, 0.18, 0.12, b, 0xff4500, { tex: 'none' });
    // Glowing chest core rune & cracked obsidian shoulder blocks
    mkMesh(gBox(0.54, 0.54, 0.18), 0xffaa20, 0, 0.25, 0.78, b, 0xff6600, { tex: 'none' }).rotation.z = Math.PI / 4;
    mkMesh(gSph(0.56, 10, 8), 0x2d181c, 0, 0.98, 0.08, b, 0x3a0800, { tex: 'none' });
    for (const d of [-1, 1]) {
      const pld = mkMesh(gBox(0.62, 0.7, 0.62), 0x3b1b20, d * 1.1, 0.48, 0, b, 0x280800, { tex: 'none' });
      pld.rotation.z = -d * 0.22;
      mkMesh(gCone(0.24, 0.56, 5), 0xff7018, d * 1.15, 0.92, 0, b, 0xff4000, { tex: 'none' });
      mkMesh(gCone(0.26, 0.98, 5), 0xff8a2a, d * 0.52, 1.48, 0.05, b, 0xcc3800, { tex: 'none' }).rotation.z = -d * 0.26;
      mkMesh(gSph(0.14, 8, 6), 0xffea60, d * 0.3, 1.0, 0.56, b, 0xffaa00, { tex: 'none' });
    }
  } else {
    // Abyssal Dragon Sovereign (Zone 3): Scaled torso, dragon snout, branching golden antlers, ribbed wings & void pearl
    mkMesh(gCyl(0.72, 0.98, 1.75, 12), 0x3a1856, 0, 0.08, 0, b, 0x200a35, bodyOpts);
    mkMesh(gBox(0.76, 1.15, 0.22), 0xd99f26, 0, 0.16, 0.65, b, 0x5a3a00, METAL_GOLD);
    mkMesh(gSph(0.75, 14, 10), 0x4d2172, 0, 0.98, 0.2, b, 0x2a1045, CLOTH_OPTS);
    // Dragon snout, fangs & floating void dragon pearl
    mkMesh(gBox(0.54, 0.36, 0.64), 0x5c2b84, 0, 0.9, 0.72, b, 0x2a1045, CLOTH_OPTS);
    for (const d of [-1, 1]) {
      mkMesh(gCone(0.06, 0.18, 4), 0xf6f0dc, d * 0.16, 0.72, 0.96, b, 0, { tex: 'none' }).rotation.x = Math.PI;
    }
    mkMesh(gSph(0.24, 12, 10), 0xff3a88, 0, 1.76, 0.45, b, 0xd01868, { tex: 'none', roughness: 0.12 });
    for (const d of [-1, 1]) {
      // Ribbed bat-dragon wings (membrane + gold spine)
      const wing = mkMesh(gBox(1.56, 0.1, 0.68), 0x8636cc, d * 1.24, 0.58, -0.32, b, 0x401070, CLOTH_OPTS);
      wing.rotation.z = d * 0.42;
      wing.rotation.y = -d * 0.34;
      const spine = mkMesh(gBox(1.6, 0.08, 0.1), 0xffd23a, d * 1.24, 0.72, -0.02, b, 0x886600, METAL_GOLD);
      spine.rotation.z = d * 0.42;
      spine.rotation.y = -d * 0.34;
      // Branching dragon antlers
      mkMesh(gCone(0.22, 1.22, 6), 0xffd23a, d * 0.44, 1.62, -0.05, b, 0x886600, METAL_GOLD).rotation.z = -d * 0.28;
      mkMesh(gCone(0.11, 0.52, 5), 0xffd23a, d * 0.66, 1.72, -0.05, b, 0x886600, METAL_GOLD).rotation.z = -d * 0.65;
      mkMesh(gSph(0.14, 8, 6), 0xff4060, d * 0.26, 1.05, 0.92, b, 0xcc1030, { tex: 'none' });
    }
  }

  b.traverse((m) => {
    if ((m as THREE.Mesh).isMesh) m.castShadow = false;
  });
  return b;
}

export function buildMonsterMesh(zoneIdx: number, zoneColor: number, isElite: boolean): THREE.Group {
  const m = new THREE.Group();
  const z = Math.min(3, zoneIdx);
  // Scaled to human-sized height (~0.51 - 0.59 world units, matching disciples ~0.54 and villagers ~0.53)
  m.scale.setScalar(0.36 + z * 0.022);
  const col = new THREE.Color(zoneColor).multiplyScalar(isElite ? 1.12 : 0.72).getHex();
  const darkCol = new THREE.Color(col).multiplyScalar(0.55).getHex();
  const em = isElite ? new THREE.Color(zoneColor).multiplyScalar(0.36).getHex() : 0;

  // Keep children[0] as the main body mesh with unique material so sect.ts aura() works cleanly
  const torso = mkMesh(gCyl(0.3, 0.24, 0.56, 10), col, 0, 0.66, 0, m, em, { ...CLOTH_OPTS, unique: true });
  torso.scale.set(1.18, 1, 0.86);
  // Armored chest ridge & loincloth belt
  mkMesh(gBox(0.52, 0.34, 0.38), darkCol, 0, 0.68, 0.06, m, 0, CLOTH_OPTS);
  mkMesh(gBox(0.5, 0.1, 0.36), 0x362418, 0, 0.42, 0, m, 0, CLOTH_OPTS);

  // Beast head + jaw + glowing eyes
  mkMesh(gSph(0.28, 12, 10), col, 0, 1.12, 0.08, m, em, CLOTH_OPTS);
  mkMesh(gBox(0.28, 0.13, 0.22), darkCol, 0, 1.0, 0.26, m, 0, CLOTH_OPTS);

  for (const d of [-1, 1]) {
    // Grounded beast legs & clawed feet sitting flush at y = 0
    mkMesh(gCyl(0.11, 0.09, 0.38, 8), darkCol, d * 0.15, 0.21, 0, m, 0, CLOTH_OPTS);
    mkMesh(gBox(0.19, 0.09, 0.26), 0x261d18, d * 0.15, 0.045, 0.04, m, 0, CLOTH_OPTS);

    // Muscular shoulders + hanging clawed beast arms
    mkMesh(gSph(0.15, 8, 6), darkCol, d * 0.38, 0.86, 0.02, m, 0, CLOTH_OPTS);
    mkMesh(gCyl(0.085, 0.075, 0.38, 8), col, d * 0.42, 0.62, 0.05, m, em, CLOTH_OPTS);
    mkMesh(gCone(0.065, 0.16, 5), isElite ? 0xffd23a : 0xe4d6b8, d * 0.42, 0.36, 0.08, m, isElite ? 0x664400 : 0, { tex: 'none' }).rotation.x = Math.PI * 0.88;

    // Shoulder spikes, horns & glowing eyes
    mkMesh(gCone(0.075, 0.22, 5), isElite ? 0xffd23a : 0xe8d8b8, d * 0.42, 1.02, 0.02, m, isElite ? 0x664400 : 0, { tex: 'none' }).rotation.z = -d * 0.38;
    mkMesh(gCone(0.09, 0.34, 5), isElite ? 0xffd23a : 0xf0e0c0, d * 0.2, 1.38, 0.04, m, isElite ? 0x664400 : 0, { tex: 'none' }).rotation.z = -d * 0.28;
    mkMesh(gSph(0.058, 8, 6), 0xff4040, d * 0.12, 1.15, 0.31, m, 0xa01818, { tex: 'none' });
  }

  if (isElite) {
    const crest = mkMesh(gTorus(0.28, 0.03, 6, 18), 0xffd23a, 0, 1.4, -0.02, m, 0xaa7700, METAL_GOLD);
    crest.rotation.x = Math.PI * 0.18;
  }

  const blob = createBlobShadow(0.74);
  m.add(blob);

  m.traverse((o) => {
    if ((o as THREE.Mesh).isMesh) o.castShadow = false;
  });
  return m;
}
