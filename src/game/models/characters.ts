import * as THREE from 'three';
import { LN, TA, TC } from '../constants';
import {
  createBlobShadow,
  dimColor,
  gBox,
  gCone,
  gCyl,
  gDodeca,
  gGourd,
  gIco,
  gOcta,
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
    mkMesh(gBox(0.66, 0.08, 0.42), 0xf6f0de, 0, 0.99, 0, bd, 0, CLOTH_OPTS);
    for (const s of [-1, 1]) {
      mkMesh(gOcta(0.042, 0), tr, s * 0.18, -L - 0.06, 0, p2, te, METAL_GOLD);
    }
  } else {
    const e = mkMesh(gCyl(0.06, 0.06, 0.022, 6), tr, 0, -0.2, -0.024, pv, te, METAL_GOLD);
    e.rotation.x = Math.PI / 2;
    mkMesh(gBox(w * 0.9, 0.025, 0.038), tr, 0, -0.1, -0.024, pv, te, METAL_GOLD);
    mkMesh(gBox(0.46, 0.05, 0.34), lin, 0, 0.985, 0, bd, 0, CLOTH_OPTS);
  }

  // Front cloak clasp jewel & dual golden chain clasps
  mkMesh(
    gOcta(0.044, 0),
    isMaster ? 0xffd23a : 0x7ee8ff,
    0,
    0.95,
    f ? 0.16 : 0.2,
    bd,
    isMaster ? 0xaa7700 : 0x2080a0,
    { tex: 'none', roughness: 0.18, metalness: 0.3 }
  );
  for (const s of [-1, 1]) {
    mkMesh(gOcta(0.024, 0), tr, s * (f ? 0.11 : 0.14), 0.96, f ? 0.14 : 0.175, bd, te, METAL_GOLD);
  }
  bd.userData.cp = pv;
  return pv;
}

function buildLineageWeapon(h: AvatarRig, sw: THREE.Group, wc: number): void {
  const ln = h.master ? 0 : (h.ln ?? -1);
  const plus = h.plus || 0;
  const em = ln >= 0 ? dimColor(LN[ln]?.c ?? wc) : dimColor(wc);

  if (ln === 1) {
    // สายกายา: Heavy Dragon Crescent Halberd with back spike, pommel & crimson silk tassel
    mkMesh(gCyl(0.024, 0.028, 1.08, 6), 0x4e2d18, 0, 0.38, 0, sw, 0, { tex: 'none', roughness: 0.65 });
    mkMesh(gCyl(0.036, 0.036, 0.06, 6), 0xd9b860, 0, 0.04, 0, sw, 0x553d00, METAL_GOLD);
    mkMesh(gCone(0.04, 0.1, 4), 0xd9b860, 0, -0.18, 0, sw, 0x553d00, METAL_GOLD).rotation.x = Math.PI;
    mkMesh(gCone(0.05, 0.26, 4), 0xdce4ec, 0, 1.0, 0, sw, em, METAL_STEEL);
    const blade = mkMesh(gBox(0.24, 0.34, 0.026), wc, 0.125, 0.72, 0, sw, em, METAL_STEEL);
    blade.rotation.z = -0.18;
    mkMesh(gBox(0.18, 0.064, 0.04), 0xffd23a, 0.05, 0.72, 0, sw, 0x664400, METAL_GOLD);
    mkMesh(gCone(0.048, 0.14, 4), 0xd9b860, -0.08, 0.72, 0, sw, 0x553d00, METAL_GOLD).rotation.z = Math.PI / 2;
    mkMesh(gBox(0.03, 0.14, 0.026), 0xd92c3e, -0.03, 0.6, 0.03, sw, 0x550c14, CLOTH_OPTS).rotation.z = 0.25;
  } else if (ln === 2) {
    // สายธาตุ: Five-Element Arcane Lotus Staff with faceted crystal core & twin rune rings
    mkMesh(gCyl(0.022, 0.026, 0.96, 6), 0x5a3668, 0, 0.34, 0, sw, 0, { tex: 'none', roughness: 0.55 });
    mkMesh(gCyl(0.058, 0.034, 0.08, 6), 0xffd23a, 0, 0.82, 0, sw, 0x664400, METAL_GOLD);
    for (const s of [-1, 1]) {
      const prong = mkMesh(gBox(0.024, 0.16, 0.024), 0xffd23a, s * 0.068, 0.9, 0, sw, 0x664400, METAL_GOLD);
      prong.rotation.z = -s * 0.3;
      const prongZ = mkMesh(gBox(0.022, 0.14, 0.022), 0xffd23a, 0, 0.89, s * 0.06, sw, 0x664400, METAL_GOLD);
      prongZ.rotation.x = s * 0.28;
    }
    const orb = mkMesh(gOcta(0.088, 0), 0x4aa8ff, 0, 0.96, 0, sw, 0x2680ee, {
      tex: 'none',
      roughness: 0.15,
      metalness: 0.25,
    });
    orb.castShadow = false;
    const ring = mkMesh(gTorus(0.12, 0.012, 4, 8), 0x80e8ff, 0, 0.96, 0, sw, 0x40b8ff, { tex: 'none' });
    ring.rotation.x = Math.PI * 0.35;
    const ring2 = mkMesh(gTorus(0.105, 0.01, 4, 8), 0xffd23a, 0, 0.96, 0, sw, 0x664400, METAL_GOLD);
    ring2.rotation.y = Math.PI * 0.35;
  } else if (ln === 3) {
    // สายโอสถ: Jade Alchemy Gourd Staff with sash bow, stopper & floating pill bead
    mkMesh(gCyl(0.022, 0.025, 0.92, 6), 0x2e6e58, 0, 0.32, 0, sw, 0, { tex: 'none', roughness: 0.45 });
    mkMesh(gCyl(0.036, 0.036, 0.05, 6), 0xffd23a, 0, 0.78, 0, sw, 0x664400, METAL_GOLD);
    mkMesh(gGourd(0.88), 0xd9a830, 0, 0.79, 0, sw, 0x553800, METAL_GOLD);
    mkMesh(gCyl(0.02, 0.024, 0.04, 5), 0x784e2d, 0, 1.03, 0, sw, 0, { tex: 'none' });
    mkMesh(gBox(0.14, 0.028, 0.04), 0xd93a5a, 0, 0.92, 0, sw, 0x601020, CLOTH_OPTS);
    mkMesh(gBox(0.028, 0.14, 0.02), 0xd93a5a, 0.075, 0.84, 0, sw, 0x601020, CLOTH_OPTS).rotation.z = 0.2;
    mkMesh(gOcta(0.05, 0), 0xff8ad8, 0, 1.11, 0, sw, 0xe048a8, {
      tex: 'none',
      transparent: true,
      opacity: 0.84,
      unique: true,
    });
  } else if (ln === 4) {
    // สายค่ายกล: Runic Repeating Spirit Bow with carved limbs, sight gem & energy bolt
    mkMesh(gCyl(0.024, 0.024, 0.2, 5), 0x5a3a1a, 0, 0.06, 0, sw, 0, { tex: 'none' });
    mkMesh(gBox(0.055, 0.07, 0.28), 0x4e2d18, 0, 0.36, 0.1, sw, 0, { tex: 'none' });
    const bowFrame = mkMesh(gTorus(0.36, 0.028, 4, 8, Math.PI * 1.15), 0xd99f26, 0, 0.36, 0.08, sw, 0x664400, METAL_GOLD);
    bowFrame.rotation.z = -Math.PI * 0.575;
    bowFrame.rotation.y = Math.PI * 0.5;
    mkMesh(gOcta(0.036, 0), 0x60e8ff, 0, 0.42, 0.18, sw, 0x1090cc, { tex: 'none' });
    mkMesh(gCyl(0.012, 0.012, 0.55, 4), 0xffcf55, 0, 0.36, -0.04, sw, 0xffaa00, { tex: 'none' });
    const bolt = mkMesh(gCyl(0.014, 0.014, 0.54, 4), 0xffb830, 0, 0.36, 0.2, sw, 0xe08010, { tex: 'none' });
    bolt.rotation.x = Math.PI / 2;
    mkMesh(gCone(0.04, 0.11, 4), 0xffe880, 0, 0.36, 0.49, sw, 0xffcc20, METAL_GOLD).rotation.x = Math.PI / 2;
  } else if (ln === 0) {
    // สายกระบี่ (or Master): Ornate Xianxia Spirit Sword with winged crossguard, fuller & crimson tassel
    mkMesh(gBox(0.074, 0.86, 0.026), wc, 0, 0.5, 0, sw, em, METAL_STEEL);
    mkMesh(gBox(0.026, 0.74, 0.034), 0xffd23a, 0, 0.47, 0, sw, 0x664400, METAL_GOLD);
    mkMesh(gCone(0.054, 0.16, 4), wc, 0, 0.99, 0, sw, em, METAL_STEEL);
    mkMesh(gBox(0.28, 0.048, 0.078), 0xe0bd56, 0, 0.06, 0, sw, 0x664400, METAL_GOLD);
    for (const s of [-1, 1]) {
      mkMesh(gCone(0.024, 0.07, 4), 0xffd23a, s * 0.15, 0.08, 0, sw, 0x664400, METAL_GOLD).rotation.z = -s * 0.65;
    }
    mkMesh(gOcta(0.04, 0), 0x40e8ff, 0, 0.06, 0.038, sw, 0x1090b0, { tex: 'none' });
    mkMesh(gCyl(0.024, 0.024, 0.15, 5), 0x4a2f1a, 0, -0.04, 0, sw, 0, { tex: 'none' });
    mkMesh(gOcta(0.032, 0), 0xffd23a, 0, -0.11, 0, sw, 0x664400, METAL_GOLD);
    mkMesh(gBox(0.028, 0.15, 0.028), 0xc92c3e, 0, -0.18, 0, sw, 0x4a0c14, CLOTH_OPTS);
  } else {
    // Unawakened training sword
    mkMesh(gBox(0.064, 0.72, 0.026), 0x9aa4b0, 0, 0.42, 0, sw, 0, METAL_STEEL);
    mkMesh(gCone(0.044, 0.12, 4), 0x9aa4b0, 0, 0.84, 0, sw, 0, METAL_STEEL);
    mkMesh(gBox(0.22, 0.042, 0.065), 0x8b6b3d, 0, 0.05, 0, sw, 0, { tex: 'none' });
    mkMesh(gCyl(0.022, 0.022, 0.13, 5), 0x4a2f1a, 0, -0.04, 0, sw, 0, { tex: 'none' });
  }

  if (plus > 0) {
    const auraCol = ln >= 0 ? (LN[ln]?.c ?? wc) : wc;
    const o = mkMesh(
      gIco(0.088 + 0.022 * plus, 0),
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
 * Rich, multi-layered faceted low-poly Xianxia Disciple / Master rig.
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

  // Outer layered martial robe + crisp silk inner robe + front tabard panel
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

  // Tier 2+ Armored Chest Plastron + winged collar ridge on Tier 3+
  if (t >= 2) {
    mkMesh(gBox(f ? 0.25 : 0.34, 0.19, 0.036), trimCol, 0, 0.82, f ? 0.142 : 0.182, bd, trimEm, trimOpts);
    mkMesh(gOcta(0.044, 0), wc, 0, 0.82, f ? 0.165 : 0.205, bd, dimColor(wc), { tex: 'none', roughness: 0.2 });
    if (t >= 3) {
      for (const s of [-1, 1]) {
        mkMesh(gBox(0.085, 0.04, 0.04), trimCol, s * 0.12, 0.9, f ? 0.135 : 0.175, bd, trimEm, trimOpts).rotation.z = -s * 0.3;
      }
    }
  }

  // Flowing low-poly skirt for female disciples, or martial coat-tails & side guards for male disciples/Master
  if (f) {
    mkMesh(gCyl(0.19, 0.28, 0.28, 6), ac, 0, 0.42, 0, bd, ae, CLOTH_OPTS);
    mkMesh(gCyl(0.16, 0.23, 0.26, 6), 0xf8f1e2, 0, 0.41, 0.028, bd, 0, CLOTH_OPTS);
    mkMesh(gCyl(0.275, 0.285, 0.032, 6), trimCol, 0, 0.29, 0, bd, trimEm, trimOpts);
  } else {
    mkMesh(gBox(0.4, 0.2, 0.045), ac, 0, 0.41, -0.145, bd, ae, CLOTH_OPTS);
    mkMesh(gBox(0.41, 0.032, 0.052), trimCol, 0, 0.315, -0.145, bd, trimEm, trimOpts);
    for (const s of [-1, 1]) {
      mkMesh(gBox(0.048, 0.16, 0.24), ac, s * 0.225, 0.43, 0, bd, ae, CLOTH_OPTS);
      mkMesh(gBox(0.054, 0.03, 0.25), trimCol, s * 0.225, 0.355, 0, bd, trimEm, trimOpts);
    }
  }
  // Ornate front waist tabard banner
  mkMesh(gBox(0.11, 0.22, 0.024), t >= 2 ? ac : 0x203a6c, 0, 0.37, f ? 0.16 : 0.195, bd, ae, CLOTH_OPTS);
  mkMesh(gBox(0.12, 0.025, 0.028), trimCol, 0, 0.27, f ? 0.16 : 0.195, bd, trimEm, trimOpts);

  // Waist sash + jade/gold buckle + hanging jade disc + miniature waist alchemy gourd
  mkMesh(gBox(f ? 0.39 : 0.51, 0.08, f ? 0.29 : 0.36), 0x3b2416, 0, 0.52, 0, bd, 0, CLOTH_OPTS);
  mkMesh(gBox(0.11, 0.076, 0.03), t >= 2 ? 0xffd23a : 0x5ae0b8, 0, 0.52, f ? 0.156 : 0.192, bd, t >= 2 ? 0x664400 : 0x1a6852, METAL_GOLD);
  mkMesh(gCyl(0.026, 0.026, 0.016, 6), 0x5ef0c0, -0.14, 0.42, f ? 0.14 : 0.17, bd, 0x1a7a5c, { tex: 'none' }).rotation.x = Math.PI / 2;
  mkMesh(gBox(0.018, 0.08, 0.015), 0xc82c38, -0.14, 0.35, f ? 0.14 : 0.17, bd, 0, CLOTH_OPTS);
  mkMesh(gGourd(0.22), 0xb87634, 0.17, 0.43, f ? 0.11 : 0.14, bd, 0, CLOTH_OPTS);

  h.body = bd;
  h.leg = [];
  h.arm = [];
  for (const s of [-1, 1]) {
    const l = grp(bd, s * 0.11, 0.45, 0);
    mkMesh(gCyl(0.074, 0.066, 0.36, 5), 0x262e45, 0, -0.2, 0, l, 0, CLOTH_OPTS);
    if (t >= 1) {
      mkMesh(gBox(0.11, 0.13, 0.12), trimCol, 0, -0.25, 0.02, l, trimEm, trimOpts);
    }
    mkMesh(gBox(0.15, 0.12, 0.22), 0x331f12, 0, -0.41, 0.025, l, 0, CLOTH_OPTS);
    mkMesh(gCone(0.05, 0.08, 4), 0x331f12, 0, -0.42, 0.145, l, 0, CLOTH_OPTS).rotation.x = Math.PI * 0.42;
    mkMesh(gBox(0.16, 0.036, 0.175), trimCol, 0, -0.34, 0, l, trimEm, trimOpts);
    h.leg.push(l);

    const r = grp(bd, s * (f ? 0.25 : 0.32), 0.93, 0);
    mkMesh(gCyl(0.062, 0.078, 0.34, 5), ac, 0, -0.17, 0, r, ae, CLOTH_OPTS);
    if (t >= 1) {
      mkMesh(gCyl(0.074, 0.068, 0.13, 5), trimCol, 0, -0.26, 0, r, trimEm, trimOpts);
    }
    mkMesh(gCyl(0.082, 0.082, 0.044, 5), trimCol, 0, -0.32, 0, r, trimEm, trimOpts);
    mkMesh(gBox(0.115, 0.115, 0.115), SKN, 0, -0.37, 0, r, 0, SKIN_OPTS);

    if (t >= 2) {
      const pld = mkMesh(gBox(0.22, 0.088, 0.24), trimCol, s * 0.028, 0.048, 0, r, trimEm, trimOpts);
      pld.rotation.z = -s * 0.2;
      mkMesh(gCone(0.035, 0.09, 4), trimCol, s * 0.09, 0.11, 0, r, trimEm, trimOpts).rotation.z = -s * 0.45;
      mkMesh(gBox(0.16, 0.13, 0.17), ac, 0, 0, 0, r, ae, CLOTH_OPTS);
    } else if (f) {
      mkMesh(gBox(0.15, 0.12, 0.16), ac, 0, 0, 0, r, ae, CLOTH_OPTS);
    } else {
      mkMesh(gBox(0.17, 0.11, 0.2), ac, 0, 0.02, 0, r, ae, CLOTH_OPTS);
    }
    h.arm.push(r);
  }

  // Angular blocky-chibi low-poly head & crisp facial features
  mkMesh(gBox(0.37, 0.37, 0.37), SKN, 0, 1.15, 0, bd, 0, SKIN_OPTS);
  for (const s of [-1, 1]) {
    mkMesh(gBox(0.045, 0.072, 0.045), SKN, s * 0.195, 1.14, 0, bd, 0, SKIN_OPTS);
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
    const br = mkMesh(gBox(0.084, 0.016, 0.015), f ? 0x5c2b14 : 0x201308, s * 0.074, 1.224, 0.188, bd, 0, HAIR_OPTS);
    br.rotation.z = f ? s * 0.14 : -s * 0.2;
    mkMesh(gBox(0.042, 0.022, 0.012), 0xf69a88, s * 0.115, 1.1, 0.186, bd, 0, SKIN_OPTS);
  }
  mkMesh(gBox(0.028, 0.032, 0.028), f ? 0xf2c8a8 : 0xd8a070, 0, 1.132, 0.205, bd, 0, SKIN_OPTS);
  mkMesh(gBox(0.064, 0.015, 0.015), 0x944232, 0, 1.076, 0.199, bd, 0, SKIN_OPTS);

  // Cape
  h.cp = buildCape(bd, !!h.master, f, t);

  // Angular low-poly Hair with crisp crown, bangs, cheek side-locks & Daoist hairpin crown
  const hairCol = h.master ? (f ? 0x221814 : 0xe4e0d8) : f ? 0x5e2a14 : 0x24170d;
  mkMesh(gBox(0.4, 0.135, 0.4), hairCol, 0, 1.295, -0.01, bd, 0, HAIR_OPTS);
  mkMesh(gBox(0.41, 0.2, 0.13), hairCol, 0, 1.18, -0.155, bd, 0, HAIR_OPTS);
  for (const s of [-1, 1]) {
    const bang = mkMesh(gBox(0.16, 0.095, 0.065), hairCol, s * 0.09, 1.31, 0.165, bd, 0, HAIR_OPTS);
    bang.rotation.z = -s * 0.24;
    bang.rotation.y = s * 0.22;
    const lock = mkMesh(gBox(0.055, 0.26, 0.08), hairCol, s * 0.195, 1.11, 0.065, bd, 0, HAIR_OPTS);
    lock.rotation.z = s * 0.08;
  }
  const centerBang = mkMesh(gCone(0.045, 0.11, 4), hairCol, 0, 1.28, 0.195, bd, 0, HAIR_OPTS);
  centerBang.rotation.x = Math.PI - 0.18;

  if (f) {
    mkMesh(gBox(0.4, 0.48, 0.11), hairCol, 0, 0.95, -0.18, bd, 0, HAIR_OPTS);
    mkMesh(gBox(0.14, 0.11, 0.14), hairCol, 0, 1.39, -0.08, bd, 0, HAIR_OPTS);
    mkMesh(gCyl(0.012, 0.012, 0.34, 4), t >= 3 ? 0xffd23a : 0x62ecc2, 0, 1.4, -0.08, bd, t >= 3 ? 0x664400 : 0x1a8060, METAL_GOLD).rotation.z = 1.25;
    for (const s of [-1, 1]) {
      mkMesh(gOcta(0.028, 0), 0x62ecc2, s * 0.16, 1.34, 0.04, bd, 0x1a8060, { tex: 'none' });
    }
    mkMesh(gBox(0.42, 0.045, 0.36), t >= 3 ? 0xffd23a : 0x4282a8, 0, 1.33, 0, bd, trimEm, CLOTH_OPTS);
  } else {
    mkMesh(gCyl(0.068, 0.078, 0.13, 6), hairCol, 0, 1.41, -0.02, bd, 0, HAIR_OPTS);
    mkMesh(gBox(0.41, 0.052, 0.41), t >= 2 ? 0xffd23a : 0xb5651d, 0, 1.24, 0, bd, t >= 2 ? 0x664400 : 0, t >= 2 ? METAL_GOLD : CLOTH_OPTS);
    if (t >= 2 || h.master) {
      mkMesh(gCyl(0.085, 0.085, 0.1, 6), 0xffd23a, 0, 1.41, -0.02, bd, 0x775500, METAL_GOLD);
      mkMesh(gOcta(0.036, 0), 0x5eeeff, 0, 1.24, 0.215, bd, 0x1090b0, { tex: 'none' });
      mkMesh(gCyl(0.01, 0.01, 0.28, 4), 0xffd23a, 0, 1.43, -0.02, bd, 0x775500, METAL_GOLD).rotation.z = Math.PI / 2;
    }
    mkMesh(gBox(0.05, 0.22, 0.022), 0xb5651d, -0.08, 1.14, -0.225, bd, 0, CLOTH_OPTS);
  }

  // Lineage Spirit Weapon in right hand
  const sw = new THREE.Group();
  sw.position.set(0, -0.37, 0.02);
  h.arm[1].add(sw);
  h.sw = sw;
  buildLineageWeapon(h, sw, wc);

  // High-tier Ground Ring & Multi-Feathered Immortal Halo/Wings
  if (t >= 3) {
    const r = mkMesh(
      gTorus(2.2, 0.032, 4, 12),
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
    for (const s of [-1, 1]) {
      for (let k = 0; k < 4; k++) {
        const w = mkMesh(
          gBox(0.92 - k * 0.15, 0.05, 0.18 - k * 0.02),
          k === 0 ? 0xffea88 : 0xffd23a,
          s * (0.54 - k * 0.08),
          1.12 - k * 0.13,
          -0.23 - k * 0.02,
          bd,
          0xaa7810,
          { transparent: true, opacity: 0.9, roughness: 0.24, tex: 'none' }
        );
        w.rotation.z = s * (0.64 - k * 0.16);
        w.rotation.y = s * 0.36;
      }
      mkMesh(gOcta(0.055, 0), 0x80f0ff, s * 0.98, 1.28, -0.26, bd, 0x20a0e0, { tex: 'none' });
    }
    const halo = mkMesh(gTorus(0.28, 0.028, 4, 8), 0xffee88, 0, 1.58, -0.1, bd, 0xffd23a, { tex: 'none' });
    halo.rotation.x = Math.PI * 0.12;
  }

  // Grounded soft contact shadow (disciple HP bars are rendered cleanly in the overhead HUD layer)
  h.bar = undefined;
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
  const skirt = !old && !kid && !(wk && role === 1) && Math.random() < 0.38;
  const hc = old
    ? pick([0xd8d8d0, 0xbcbcb4])
    : pick([0x2a1a0e, 0x4a2f1a, 0x7a4a22, 0x1a1a1a, 0xa8823f]);

  const u: {
    leg: THREE.Group[];
    arm: THREE.Group[];
    cl: number;
    b: THREE.Group;
    hm: THREE.Group;
    tools?: Record<string, THREE.Group>;
  } = { leg: [], arm: [], cl: c, b: new THREE.Group(), hm: new THREE.Group() };
  u.b = grp(g);

  for (const k of [-1, 1]) {
    const l = grp(u.b, k * 0.072, 0.22, 0);
    mkMesh(gCyl(0.048, 0.045, 0.21, 5), pa, 0, -0.11, 0, l, 0, CLOTH_OPTS);
    mkMesh(gBox(0.105, 0.055, 0.14), pick([0x3a2a1a, 0x4a2f1a, 0x5a3a1a]), 0, -0.2, 0.02, l, 0, CLOTH_OPTS);
    u.leg.push(l);

    const r = grp(u.b, k * 0.18, 0.46, 0);
    mkMesh(gCyl(0.038, 0.044, 0.21, 5), c, 0, -0.1, 0, r, 0, CLOTH_OPTS);
    mkMesh(gCyl(0.046, 0.046, 0.032, 5), 0xe8dcc0, 0, -0.19, 0, r, 0, CLOTH_OPTS);
    mkMesh(gBox(0.068, 0.068, 0.068), sk, 0, -0.23, 0, r, 0, SKIN_OPTS);
    u.arm.push(r);
  }

  // Layered tunic + waistcoat vest + collar trim + belt pouch + apron
  mkMesh(gBox(0.28, 0.28, 0.18), c, 0, 0.36, 0, u.b, 0, CLOTH_OPTS);
  mkMesh(gBox(0.16, 0.16, 0.19), 0xf0e4ca, 0, 0.41, 0.008, u.b, 0, CLOTH_OPTS);
  mkMesh(gBox(0.295, 0.038, 0.195), pick([0x4a2f1a, 0x6b4a2a, 0x2a1a0e]), 0, 0.25, 0, u.b, 0, CLOTH_OPTS);
  mkMesh(gBox(0.06, 0.07, 0.045), 0x8a5e34, -0.12, 0.22, 0.08, u.b, 0, CLOTH_OPTS);
  if (skirt) {
    mkMesh(gCyl(0.13, 0.195, 0.2, 6), pick([c, 0x6b3a3a, 0x4a5a3a, 0x5a4a6a]), 0, 0.16, 0, u.b, 0, CLOTH_OPTS);
  }
  if (Math.random() < 0.45) {
    mkMesh(gBox(0.17, 0.24, 0.015), pick([0xe8dcc0, 0xd8c8a0, 0xf2e6c8]), 0, 0.27, 0.098, u.b, 0, CLOTH_OPTS);
  }

  // Blocky low-poly head + ears + crisp facial features
  mkMesh(gBox(0.22, 0.22, 0.22), sk, 0, 0.61, 0, u.b, 0, SKIN_OPTS);
  for (const s of [-1, 1]) {
    mkMesh(gBox(0.028, 0.045, 0.03), sk, s * 0.118, 0.61, 0, u.b, 0, SKIN_OPTS);
    mkMesh(gBox(0.032, 0.01, 0.012), 0x1e140c, s * 0.045, 0.646, 0.12, u.b, 0, HAIR_OPTS);
    mkMesh(gBox(0.03, 0.032, 0.012), 0xffffff, s * 0.045, 0.628, 0.118, u.b, 0, { tex: 'none' });
    mkMesh(gBox(0.02, 0.026, 0.014), 0x221810, s * 0.045, 0.626, 0.122, u.b, 0, { tex: 'none' });
    mkMesh(gBox(0.008, 0.009, 0.008), 0xffffff, s * 0.05, 0.634, 0.128, u.b, 0xffffff, { tex: 'none' });
    mkMesh(gBox(0.03, 0.015, 0.01), 0xf0a088, s * 0.07, 0.59, 0.111, u.b, 0, SKIN_OPTS);
  }
  mkMesh(gBox(0.045, 0.012, 0.012), 0x7a3a2a, 0, 0.575, 0.122, u.b, 0, SKIN_OPTS);

  // Angular low-poly hats & hair styles
  const cap = () => {
    mkMesh(gBox(0.24, 0.095, 0.24), hc, 0, 0.695, -0.008, u.b, 0, HAIR_OPTS);
    mkMesh(gBox(0.245, 0.14, 0.07), hc, 0, 0.64, -0.095, u.b, 0, HAIR_OPTS);
  };
  const hs = skirt
    ? pick([2, 4, 5])
    : wk && role === 0
    ? 1
    : old
    ? pick([0, 1, 5, 6])
    : kid
    ? pick([3, 4, 5, 2])
    : pick([0, 1, 2, 3, 4, 5]);
  if (hs === 0) {
    mkMesh(gCyl(0.2, 0.2, 0.022, 6), 0xd9b860, 0, 0.7, 0, u.b, 0, CLOTH_OPTS);
    mkMesh(gCyl(0.09, 0.11, 0.09, 6), 0xd9b860, 0, 0.75, 0, u.b, 0, CLOTH_OPTS);
    mkMesh(gCyl(0.112, 0.112, 0.025, 6), pick([0x8a3a2a, 0x3a5a7a, 0x5a7a4a]), 0, 0.725, 0, u.b, 0, CLOTH_OPTS);
  } else if (hs === 1) {
    // Hexagonal Xianxia bamboo farmer hat with crown cap & brim band
    mkMesh(gCone(0.25, 0.145, 6), 0xd9c07a, 0, 0.77, 0, u.b, 0, CLOTH_OPTS);
    mkMesh(gCone(0.09, 0.055, 6), 0xb89648, 0, 0.82, 0, u.b, 0, CLOTH_OPTS);
    mkMesh(gCyl(0.005, 0.005, 0.12, 4), 0x5a3a1a, 0, 0.6, 0.1, u.b, 0, CLOTH_OPTS);
  } else if (hs === 2) {
    const sc = pick([0xb03a2a, 0x3a6a8a, 0xd9a020, 0x7a5a8a, 0x5a7a4a]);
    mkMesh(gBox(0.24, 0.095, 0.24), sc, 0, 0.695, -0.015, u.b, 0, CLOTH_OPTS);
    mkMesh(gBox(0.06, 0.08, 0.04), sc, 0, 0.62, -0.13, u.b, 0, CLOTH_OPTS);
  } else if (hs === 3) {
    cap();
    mkMesh(gBox(0.08, 0.04, 0.04), hc, 0.06, 0.74, 0.06, u.b, 0, HAIR_OPTS);
  } else if (hs === 4) {
    cap();
    mkMesh(gBox(0.09, 0.08, 0.09), hc, 0, 0.76, -0.08, u.b, 0, HAIR_OPTS);
    mkMesh(gBox(0.02, 0.02, 0.16), 0xe8b848, 0, 0.77, -0.08, u.b, 0, METAL_GOLD);
  } else if (hs === 5) {
    cap();
    mkMesh(gBox(0.24, 0.24, 0.06), hc, 0, 0.56, -0.1, u.b, 0, HAIR_OPTS);
    mkMesh(gBox(0.25, 0.03, 0.03), pick([0xb03a2a, 0xd9a020, 0xe8dcc0]), 0, 0.71, 0.03, u.b, 0, CLOTH_OPTS);
  } else {
    mkMesh(gBox(0.04, 0.06, 0.2), hc, 0.125, 0.62, -0.02, u.b, 0, HAIR_OPTS);
    mkMesh(gBox(0.04, 0.06, 0.2), hc, -0.125, 0.62, -0.02, u.b, 0, HAIR_OPTS);
  }

  if (!skirt && !kid && Math.random() < (old ? 0.7 : 0.25)) {
    mkMesh(gBox(0.15, 0.09, 0.05), hc, 0, 0.54, 0.1, u.b, 0, HAIR_OPTS);
  }
  if (old) u.b.rotation.x = 0.08;

  // Task-specific handheld tools mounted to right hand:
  // h = Builder Hammer, x = Woodcutter Axe, p = Miner Pickaxe, k = Harvest Sickle, w = Farming Hoe
  const tWrap = grp(u.arm[1], 0, -0.2, 0);
  const tools: Record<string, THREE.Group> = {};

  // 'h' Builder Hammer / Mallet
  const hTool = (tools.h = u.hm = grp(tWrap, 0, 0, 0));
  mkMesh(gBox(0.04, 0.04, 0.28), 0x7a4a22, 0, 0, 0.11, hTool, 0, { tex: 'none' });
  mkMesh(gBox(0.11, 0.16, 0.095), 0x8899aa, 0, 0, 0.23, hTool, 0, METAL_STEEL);
  mkMesh(gBox(0.12, 0.04, 0.105), 0x444b54, 0, 0, 0.23, hTool, 0, METAL_STEEL);

  // 'x' Woodcutter Axe
  const xTool = (tools.x = grp(tWrap, 0, 0, 0));
  mkMesh(gBox(0.038, 0.038, 0.34), 0x7a4a22, 0, 0, 0.14, xTool, 0, { tex: 'none' });
  mkMesh(gBox(0.045, 0.09, 0.075), 0x4c545e, 0, 0.02, 0.27, xTool, 0, METAL_STEEL);
  mkMesh(gBox(0.024, 0.15, 0.12), 0xc5cfd9, 0, 0.07, 0.29, xTool, 0, METAL_STEEL);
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

  // 'k' Harvesting Sickle (crescent steel hook blade)
  const kTool = (tools.k = grp(tWrap, 0, 0, 0));
  mkMesh(gCyl(0.02, 0.022, 0.17, 6), 0x8a582b, 0, 0, 0.07, kTool, 0, { tex: 'none' }).rotation.x = Math.PI / 2;
  mkMesh(gBox(0.026, 0.036, 0.045), 0x4e555e, 0, 0, 0.16, kTool, 0, METAL_STEEL);
  const kBlade1 = mkMesh(gBox(0.018, 0.14, 0.04), 0xd4dde6, 0, 0.06, 0.19, kTool, 0, METAL_STEEL);
  kBlade1.rotation.x = -0.45;
  const kBlade2 = mkMesh(gBox(0.016, 0.13, 0.035), 0xd4dde6, 0, 0.13, 0.14, kTool, 0, METAL_STEEL);
  kBlade2.rotation.x = -1.25;
  const kTip = mkMesh(gBox(0.014, 0.09, 0.025), 0xd4dde6, 0, 0.14, 0.06, kTool, 0, METAL_STEEL);
  kTip.rotation.x = -2.0;
  kTool.visible = false;

  // 'w' Farming Hoe (long wood shaft + angled flat hoe blade)
  const wTool = (tools.w = grp(tWrap, 0, 0, 0));
  mkMesh(gCyl(0.018, 0.018, 0.42, 6), 0x845328, 0, 0, 0.18, wTool, 0, { tex: 'none' }).rotation.x = Math.PI / 2;
  mkMesh(gBox(0.046, 0.05, 0.046), 0x4c545e, 0, 0, 0.37, wTool, 0, METAL_STEEL);
  const wBlade = mkMesh(gBox(0.11, 0.13, 0.02), 0x9aa4ae, 0, -0.06, 0.38, wTool, 0, METAL_STEEL);
  wBlade.rotation.x = 0.25;
  wTool.visible = false;

  hTool.visible = false;
  u.tools = tools;

  const blob = createBlobShadow(0.52);
  g.add(blob);

  g.scale.setScalar(kid ? 0.49 : 0.685);
  return { g, u, existingCount };
}

/**
 * High-detail faceted low-poly Zone-themed Boss models (4 unique bosses across the 4 demon zones).
 * NOTE: children[0] MUST remain the main body mesh with `unique: true` for sect.ts aura().
 */
export function buildBossMesh(zoneIdx: number, _zoneColor: number): THREE.Group {
  const b = new THREE.Group();
  const z = Math.min(3, zoneIdx);
  b.scale.setScalar(0.68 + z * 0.1);
  const bodyOpts = { ...CLOTH_OPTS, unique: true };

  if (z === 0) {
    // Cloud Spirit Ape King (พญาวานรเมฆา)
    mkMesh(gDodeca(0.98, 0), 0xeef3f8, 0, 0.12, 0, b, 0x182838, bodyOpts);
    mkMesh(gBox(1.52, 0.26, 0.98), 0x3a6494, 0, 0.14, 0.05, b, 0, CLOTH_OPTS);
    mkMesh(gBox(0.32, 0.26, 0.1), 0xffd23a, 0, 0.14, 0.54, b, 0x886600, METAL_GOLD);
    mkMesh(gOcta(0.16, 0), 0x40e8ff, 0, 0.14, 0.62, b, 0x10a0cc, { tex: 'none' });
    // Flowing crimson waist sash + ape legs & clawed feet
    mkMesh(gBox(1.36, 0.18, 0.88), 0x9e1c2c, 0, -0.14, 0, b, 0x3a0810, CLOTH_OPTS);
    for (const d of [-1, 1]) {
      mkMesh(gCyl(0.24, 0.2, 0.72, 5), 0xd4dfec, d * 0.44, -0.58, 0.02, b, 0, CLOTH_OPTS);
      mkMesh(gBox(0.38, 0.18, 0.54), 0xffd23a, d * 0.44, -0.96, 0.12, b, 0x775500, METAL_GOLD);
    }
    // Muscular ape head, roaring jaw & golden Fengchizijin headband
    mkMesh(gDodeca(0.72, 0), 0xd4dfec, 0, 0.8, 0.18, b, 0, CLOTH_OPTS);
    mkMesh(gBox(0.56, 0.26, 0.42), 0xf6d8b8, 0, 0.64, 0.56, b, 0, SKIN_OPTS);
    for (const d of [-1, 1]) {
      mkMesh(gCone(0.055, 0.14, 4), 0xffffff, d * 0.14, 0.72, 0.72, b, 0, { tex: 'none' });
    }
    const mane = mkMesh(gTorus(0.76, 0.18, 4, 8), 0xf8fbff, 0, 0.54, 0.06, b, 0x203548, CLOTH_OPTS);
    mane.rotation.x = Math.PI / 2;
    const headband = mkMesh(gTorus(0.7, 0.07, 4, 8), 0xffd23a, 0, 1.04, 0.18, b, 0x886600, METAL_GOLD);
    headband.rotation.x = Math.PI / 2;
    for (const d of [-1, 1]) {
      // Golden pheasant crown feathers + layered shoulder armor + arms
      mkMesh(gCone(0.22, 0.82, 4), 0xffd23a, d * 0.48, 1.48, 0.08, b, 0x775500, METAL_GOLD).rotation.z = -d * 0.34;
      mkMesh(gBox(0.52, 0.34, 0.54), 0x3a6494, d * 0.98, 0.48, 0.04, b, 0, CLOTH_OPTS).rotation.z = -d * 0.22;
      mkMesh(gIco(0.32, 0), 0xd4dfec, d * 0.98, 0.22, 0.05, b, 0, CLOTH_OPTS);
      mkMesh(gCyl(0.2, 0.17, 0.64, 5), 0xd4dfec, d * 1.1, -0.2, 0.12, b, 0, CLOTH_OPTS);
      mkMesh(gBox(0.34, 0.28, 0.34), 0xf6d8b8, d * 1.12, -0.58, 0.18, b, 0, SKIN_OPTS);
      mkMesh(gOcta(0.14, 0), 0x40e8ff, d * 0.32, 0.86, 0.84, b, 0x10a0cc, { tex: 'none' });
    }
    // Giant Ruyi Jingu Bang golden-banded staff
    mkMesh(gCyl(0.095, 0.095, 2.5, 6), 0xa83228, 1.24, 0.35, 0.25, b, 0, CLOTH_OPTS);
    mkMesh(gCyl(0.125, 0.125, 0.38, 6), 0xffd23a, 1.24, 1.48, 0.25, b, 0x775500, METAL_GOLD);
    mkMesh(gCyl(0.125, 0.125, 0.38, 6), 0xffd23a, 1.24, -0.78, 0.25, b, 0x775500, METAL_GOLD);
  } else if (z === 1) {
    // Gale Tempest Garuda Demon (ครุฑวายุคลั่ง)
    mkMesh(gCyl(0.66, 0.86, 1.5, 6), 0x26645c, 0, 0.12, 0, b, 0x0a302c, bodyOpts);
    mkMesh(gBox(0.76, 0.32, 0.58), 0xd9a85c, 0, 0.44, 0.3, b, 0x664400, METAL_GOLD);
    mkMesh(gOcta(0.18, 0), 0x60ffda, 0, 0.44, 0.62, b, 0x10a080, { tex: 'none' });
    // Taloned bird legs
    for (const d of [-1, 1]) {
      mkMesh(gCyl(0.16, 0.12, 0.64, 5), 0xd9a85c, d * 0.38, -0.78, 0.04, b, 0x553d00, METAL_GOLD);
      mkMesh(gCone(0.12, 0.26, 4), 0x22282c, d * 0.38, -1.04, 0.2, b, 0, METAL_STEEL).rotation.x = Math.PI * 0.45;
    }
    // Fierce eagle head, hooked golden beak & feathered crest
    mkMesh(gDodeca(0.68, 0), 0x358278, 0, 1.0, 0.1, b, 0x104038, CLOTH_OPTS);
    const beak = mkMesh(gCone(0.22, 0.5, 4), 0xffd23a, 0, 0.96, 0.78, b, 0x886600, METAL_GOLD);
    beak.rotation.x = Math.PI * 0.48;
    const windHalo = mkMesh(gTorus(1.25, 0.06, 4, 10), 0x80ffda, 0, 0.65, -0.35, b, 0x20b090, { tex: 'none' });
    windHalo.rotation.x = Math.PI * 0.08;
    for (let k = 0; k < 6; k++) {
      const wa = (k / 6) * Math.PI * 2;
      mkMesh(gOcta(0.14, 0), 0xa0ffea, Math.cos(wa) * 1.25, 0.65 + Math.sin(wa) * 1.25, -0.35, b, 0x20c090, { tex: 'none' });
    }
    for (const d of [-1, 1]) {
      // Taloned wing-arms + wide 4-tier storm wings
      mkMesh(gCyl(0.16, 0.14, 0.62, 5), 0x2f7d72, d * 0.92, 0.12, 0.16, b, 0x0a302c, CLOTH_OPTS).rotation.z = d * 0.35;
      mkMesh(gCone(0.1, 0.3, 4), 0xffd23a, d * 1.06, -0.24, 0.24, b, 0x664400, METAL_GOLD).rotation.x = Math.PI;
      for (let k = 0; k < 4; k++) {
        const wing = mkMesh(
          gBox(1.48 - k * 0.22, 0.11, 0.36 - k * 0.04),
          k === 0 ? 0x60e8c0 : 0x289a84,
          d * (1.06 - k * 0.11),
          0.66 - k * 0.2,
          -0.28,
          b,
          0x107058,
          CLOTH_OPTS
        );
        wing.rotation.z = d * (0.44 - k * 0.18);
        wing.rotation.y = -d * 0.32;
      }
      mkMesh(gCone(0.22, 0.9, 4), 0xf0e0b8, d * 0.42, 1.56, -0.05, b, 0, CLOTH_OPTS).rotation.z = -d * 0.35;
      mkMesh(gOcta(0.14, 0), 0xffe066, d * 0.28, 1.08, 0.68, b, 0xaa8000, { tex: 'none' });
    }
  } else if (z === 2) {
    // Abyssal Flame Titan (ยักษ์อัคคีโลกันตร์)
    mkMesh(gDodeca(1.14, 0), 0x2e1a1e, 0, 0.15, 0, b, 0x280600, { flatShading: true, tex: 'none', unique: true });
    mkMesh(gIco(0.8, 0), 0xff5a12, 0, 0.18, 0.12, b, 0xff4500, { tex: 'none' });
    mkMesh(gBox(0.58, 0.58, 0.2), 0xffaa20, 0, 0.25, 0.8, b, 0xff6600, { tex: 'none' }).rotation.z = Math.PI / 4;
    mkMesh(gBox(1.36, 0.2, 1.1), 0x3b282c, 0, -0.45, 0, b, 0, METAL_STEEL);
    mkMesh(gDodeca(0.58, 0), 0x2d181c, 0, 1.02, 0.08, b, 0x3a0800, { tex: 'none' });
    mkMesh(gBox(0.46, 0.18, 0.34), 0xff6818, 0, 0.82, 0.36, b, 0xcc3800, { tex: 'none' });
    for (const d of [-1, 1]) {
      // Heavy obsidian legs + colossal spiked magma gauntlets + volcano shoulder stacks
      mkMesh(gBox(0.42, 0.68, 0.44), 0x2e1a1e, d * 0.46, -0.82, 0, b, 0x280600, { tex: 'none' });
      const pld = mkMesh(gBox(0.64, 0.72, 0.64), 0x3b1b20, d * 1.12, 0.5, 0, b, 0x280800, { tex: 'none' });
      pld.rotation.z = -d * 0.22;
      mkMesh(gCone(0.26, 0.62, 4), 0xff7018, d * 1.18, 0.96, 0, b, 0xff4000, { tex: 'none' });
      mkMesh(gBox(0.46, 0.68, 0.46), 0x2e1a1e, d * 1.24, -0.18, 0.12, b, 0x3a0800, { tex: 'none' });
      mkMesh(gIco(0.32, 0), 0xff6a1a, d * 1.24, -0.58, 0.18, b, 0xff3800, { tex: 'none' });
      mkMesh(gCone(0.28, 1.04, 4), 0xff8a2a, d * 0.52, 1.52, 0.05, b, 0xcc3800, { tex: 'none' }).rotation.z = -d * 0.26;
      mkMesh(gOcta(0.15, 0), 0xffea60, d * 0.3, 1.04, 0.58, b, 0xffaa00, { tex: 'none' });
      // Floating magma shard satellites
      mkMesh(gDodeca(0.24, 0), 0xff5a12, d * 1.55, 1.15, -0.35, b, 0xcc3800, { tex: 'none' });
    }
  } else {
    // Abyssal Dragon Sovereign (จักรพรรดิมังกรทมิฬ - Zone 3)
    mkMesh(gCyl(0.74, 1.0, 1.78, 6), 0x3a1856, 0, 0.08, 0, b, 0x200a35, bodyOpts);
    mkMesh(gBox(0.8, 1.18, 0.24), 0xd99f26, 0, 0.16, 0.66, b, 0x5a3a00, METAL_GOLD);
    mkMesh(gOcta(0.24, 0), 0xff3a88, 0, 0.28, 0.84, b, 0xd01868, { tex: 'none', roughness: 0.12 });
    // Segmented dragon tail
    for (let k = 0; k < 4; k++) {
      mkMesh(gCone(0.26 - k * 0.04, 0.5, 5), 0x4d2172, 0, -0.68 - k * 0.12, -0.55 - k * 0.34, b, 0x2a1045, CLOTH_OPTS).rotation.x = -Math.PI * 0.45;
    }
    // Dragon head, snout, fangs, third eye & floating void crown
    mkMesh(gDodeca(0.76, 0), 0x4d2172, 0, 1.0, 0.2, b, 0x2a1045, CLOTH_OPTS);
    mkMesh(gBox(0.56, 0.38, 0.68), 0x5c2b84, 0, 0.92, 0.74, b, 0x2a1045, CLOTH_OPTS);
    for (const d of [-1, 1]) {
      mkMesh(gCone(0.065, 0.2, 4), 0xf6f0dc, d * 0.16, 0.72, 0.98, b, 0, { tex: 'none' }).rotation.x = Math.PI;
      mkMesh(gCone(0.05, 0.34, 4), 0xffd23a, d * 0.32, 0.94, 0.96, b, 0x886600, METAL_GOLD).rotation.z = -d * 0.8;
    }
    mkMesh(gOcta(0.26, 0), 0xff3a88, 0, 1.8, 0.45, b, 0xd01868, { tex: 'none', roughness: 0.12 });
    const voidCrown = mkMesh(gTorus(0.54, 0.05, 4, 8), 0xd460ff, 0, 1.82, 0.2, b, 0x8020d0, { tex: 'none' });
    voidCrown.rotation.x = Math.PI / 2;
    for (const d of [-1, 1]) {
      // Spiked imperial shoulder pauldrons & clawed arms
      mkMesh(gBox(0.52, 0.36, 0.56), 0xd99f26, d * 0.96, 0.56, 0.04, b, 0x5a3a00, METAL_GOLD).rotation.z = -d * 0.24;
      mkMesh(gCyl(0.2, 0.16, 0.68, 5), 0x4d2172, d * 1.05, 0.02, 0.16, b, 0x2a1045, CLOTH_OPTS);
      mkMesh(gCone(0.12, 0.32, 4), 0xffd23a, d * 1.05, -0.4, 0.22, b, 0x886600, METAL_GOLD).rotation.x = Math.PI;
      // Wide bat-dragon wings with gold wing-claws
      const wing = mkMesh(gBox(1.64, 0.1, 0.74), 0x8636cc, d * 1.28, 0.58, -0.34, b, 0x401070, CLOTH_OPTS);
      wing.rotation.z = d * 0.42;
      wing.rotation.y = -d * 0.34;
      const spine = mkMesh(gBox(1.68, 0.085, 0.11), 0xffd23a, d * 1.28, 0.72, -0.02, b, 0x886600, METAL_GOLD);
      spine.rotation.z = d * 0.42;
      spine.rotation.y = -d * 0.34;
      mkMesh(gCone(0.22, 1.28, 5), 0xffd23a, d * 0.44, 1.66, -0.05, b, 0x886600, METAL_GOLD).rotation.z = -d * 0.28;
      mkMesh(gCone(0.12, 0.56, 4), 0xffd23a, d * 0.68, 1.76, -0.05, b, 0x886600, METAL_GOLD).rotation.z = -d * 0.65;
      mkMesh(gOcta(0.15, 0), 0xff4060, d * 0.26, 1.08, 0.94, b, 0xcc1030, { tex: 'none' });
    }
  }

  b.traverse((m) => {
    if ((m as THREE.Mesh).isMesh) m.castShadow = false;
  });
  return b;
}

/**
 * Faceted low-poly Zone-themed Demon Monsters.
 * NOTE: m.children[0] MUST remain the main torso mesh with `unique: true` for sect.ts aura().
 */
export function buildMonsterMesh(zoneIdx: number, zoneColor: number, isElite: boolean): THREE.Group {
  const m = new THREE.Group();
  const z = Math.min(3, zoneIdx);
  m.scale.setScalar(0.36 + z * 0.022);
  const col = new THREE.Color(zoneColor).multiplyScalar(isElite ? 1.12 : 0.72).getHex();
  const darkCol = new THREE.Color(col).multiplyScalar(0.55).getHex();
  const em = isElite ? new THREE.Color(zoneColor).multiplyScalar(0.36).getHex() : 0;
  const hornCol = isElite ? 0xffd23a : 0xf0e0c0;
  const hornEm = isElite ? 0x664400 : 0;

  // Keep children[0] as the main body mesh with unique material so sect.ts aura() works cleanly
  const torso = mkMesh(gCyl(0.3, 0.24, 0.56, 6), col, 0, 0.66, 0, m, em, { ...CLOTH_OPTS, unique: true });
  torso.scale.set(1.18, 1, 0.86);
  mkMesh(gBox(0.54, 0.34, 0.4), darkCol, 0, 0.68, 0.06, m, 0, CLOTH_OPTS);
  mkMesh(gBox(0.52, 0.1, 0.38), 0x362418, 0, 0.42, 0, m, 0, CLOTH_OPTS);
  // Glowing demon chest core on Zone 2/3 or Elites
  if (z >= 2 || isElite) {
    mkMesh(gOcta(0.095, 0), isElite ? 0xffd23a : 0xff6820, 0, 0.7, 0.27, m, isElite ? 0xaa6600 : 0xcc3800, { tex: 'none' });
  }

  // Dorsal spine ridges & segmented spiked tail
  for (let spIdx = 0; spIdx < 3; spIdx++) {
    const sp = mkMesh(gCone(0.055, 0.18 - spIdx * 0.02, 4), hornCol, 0, 0.84 - spIdx * 0.16, -0.28, m, hornEm, { tex: 'none' });
    sp.rotation.x = -Math.PI * 0.4;
  }
  const tail = mkMesh(gCone(0.085, 0.48, 5), darkCol, 0, 0.32, -0.34, m, 0, CLOTH_OPTS);
  tail.rotation.x = -Math.PI * 0.62;

  // Faceted beast head + roaring jaw + twin fangs + glowing eyes
  mkMesh(gDodeca(0.28, 0), col, 0, 1.12, 0.08, m, em, CLOTH_OPTS);
  mkMesh(gBox(0.28, 0.14, 0.24), darkCol, 0, 0.99, 0.26, m, 0, CLOTH_OPTS);

  for (const d of [-1, 1]) {
    // Legs, shin plates & clawed feet
    mkMesh(gCyl(0.11, 0.09, 0.38, 5), darkCol, d * 0.15, 0.21, 0, m, 0, CLOTH_OPTS);
    mkMesh(gBox(0.19, 0.09, 0.26), 0x261d18, d * 0.15, 0.045, 0.04, m, 0, CLOTH_OPTS);

    // Armored shoulder plates + arms + twin forearm claws
    mkMesh(gIco(0.16, 0), darkCol, d * 0.39, 0.86, 0.02, m, 0, CLOTH_OPTS);
    mkMesh(gCyl(0.088, 0.078, 0.38, 5), col, d * 0.42, 0.62, 0.05, m, em, CLOTH_OPTS);
    mkMesh(gCone(0.06, 0.17, 4), hornCol, d * 0.42, 0.36, 0.08, m, hornEm, { tex: 'none' }).rotation.x = Math.PI * 0.88;

    // Shoulder spikes, jaw fangs, glowing beast eyes & Zone-themed horns
    mkMesh(gCone(0.075, 0.22, 4), hornCol, d * 0.43, 1.03, 0.02, m, hornEm, { tex: 'none' }).rotation.z = -d * 0.42;
    mkMesh(gCone(0.03, 0.09, 4), 0xffffff, d * 0.08, 1.07, 0.36, m, 0, { tex: 'none' }).rotation.x = Math.PI;
    mkMesh(gOcta(0.058, 0), z === 1 ? 0x60ffda : 0xff4040, d * 0.12, 1.15, 0.31, m, z === 1 ? 0x10a080 : 0xa01818, { tex: 'none' });

    if (z === 1) {
      // Swept wind-blade ear fins & winglet blades on arms
      mkMesh(gBox(0.24, 0.08, 0.03), 0x60e8c0, d * 0.34, 1.24, 0.02, m, 0x107058, CLOTH_OPTS).rotation.z = d * 0.45;
      mkMesh(gBox(0.04, 0.28, 0.14), 0x60e8c0, d * 0.48, 0.6, -0.06, m, 0x107058, CLOTH_OPTS).rotation.x = -0.35;
    } else if (z === 3) {
      // Abyssal void horns + back bat-wing spikes
      mkMesh(gCone(0.095, 0.42, 4), 0xd460ff, d * 0.22, 1.42, 0.04, m, 0x7010c0, { tex: 'none' }).rotation.z = -d * 0.26;
      mkMesh(gBox(0.46, 0.06, 0.22), 0x6a28a0, d * 0.48, 0.84, -0.18, m, 0x301060, CLOTH_OPTS).rotation.z = d * 0.42;
    } else {
      mkMesh(gCone(0.09, 0.36, 4), hornCol, d * 0.2, 1.38, 0.04, m, hornEm, { tex: 'none' }).rotation.z = -d * 0.28;
    }
  }

  if (isElite) {
    const crest = mkMesh(gTorus(0.28, 0.032, 4, 8), 0xffd23a, 0, 1.42, -0.02, m, 0xaa7700, METAL_GOLD);
    crest.rotation.x = Math.PI * 0.18;
  }

  const blob = createBlobShadow(0.74);
  m.add(blob);

  m.traverse((o) => {
    if ((o as THREE.Mesh).isMesh) o.castShadow = false;
  });
  return m;
}
