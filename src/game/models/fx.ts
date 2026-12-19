import * as THREE from 'three';
import { gBox, gCyl, gIco, gTorus, grp, mkMesh, pbrMat } from '../materials';

const rnd = (a: number, b: number) => a + Math.random() * (b - a);
const _boltLookTarget = new THREE.Vector3();

export type ProjectileKind =
  | 'arrow'
  | 'lance'
  | 'cannon'
  | 'orb'
  | 'disc'
  | 'talisman'
  | 'shadow';

export interface BoltOpts {
  kind?: ProjectileKind;
  arcH?: number;
  muzzle?: boolean;
}

export interface FxItem {
  m: THREE.Object3D;
  mt?: THREE.Mesh;
  l: number;
  t: number;
  s?: number;
  arc?: number;
  line?: number;
  bolt?: {
    x0: number;
    y0: number;
    z0: number;
    x1: number;
    y1: number;
    z1: number;
    c: number;
    hitBurst?: boolean;
    arcH?: number;
    yaw?: number;
    baseScale?: number;
    spinGroup?: THREE.Object3D;
    rollSpin?: number;
    yawSpin?: number;
  };
  thrust?: {
    x0: number;
    y0: number;
    z0: number;
    dx: number;
    dz: number;
    sx: number;
    sy: number;
    sz: number;
    collar?: THREE.Object3D;
  };
  beam?: {
    r: number;
    h: number;
    core?: THREE.Mesh;
    baseRing?: THREE.Mesh;
  };
  slash?: {
    spin: number;
    baseScale: number;
    core?: THREE.Mesh;
  };
  hitStar?: {
    baseScale: number;
    spin: number;
  };
  flashPulse?: {
    peakK: number;
    baseScale: number;
  };
  wind?: {
    kind: 'ring' | 'wisp';
    vx: number;
    vy: number;
    vz: number;
    maxOp: number;
    sx: number;
    sy: number;
    sz: number;
    grow: number;
    spin: number;
  };
  rift?: {
    initialOpen: number;
    closeWindow: number;
    baseScale: number;
    color: number;
  };
  martialFx?: {
    kind: 'barrier' | 'deflect' | 'shatter' | 'skillBurst' | 'starSigil' | 'ultimateAura';
    ownerKey?: string;
    tier?: 'ult' | 's2' | 'charge';
    color?: number;
    sparkAcc?: number;
    spin: number;
    baseScale: number;
    maxOp: number;
    grow: number;
    plates?: THREE.Object3D;
    pillars?: THREE.Object3D;
    sheath?: THREE.Object3D;
    blades?: THREE.Object3D;
    seals?: THREE.Object3D;
    sigil?: THREE.Object3D;
    spears?: { mesh: THREE.Object3D; dx: number; dz: number; speed: number }[];
  };
  eternalFx?: {
    kind: 'spawn' | 'vanish' | 'slain';
    spin: number;
    baseScale: number;
    pillars?: THREE.Object3D;
    sigil?: THREE.Object3D;
    rings?: THREE.Object3D;
    shards?: { mesh: THREE.Object3D; dx: number; dy: number; dz: number; speed: number; spin: number }[];
  };
  bossUltFx?: {
    kind: 'charge' | 'release';
    ownerKey?: string;
    zType: number;
    spin: number;
    baseScale: number;
    sigil?: THREE.Object3D;
    ring?: THREE.Object3D;
    ringOuter?: THREE.Object3D;
    core?: THREE.Object3D;
    beams?: THREE.Object3D;
    bolts?: THREE.Object3D;
    spikes?: { mesh: THREE.Object3D; dx: number; dz: number; baseY: number; speed: number; targetScaleY: number }[];
    blades?: { mesh: THREE.Object3D; dx: number; dz: number; speed: number; spin: number }[];
  };
  cultBurst?: {
    isGrand: boolean;
    baseScale: number;
    spin: number;
    groundSeal: THREE.Mesh;
    riseHalo: THREE.Mesh;
    pillar: THREE.Mesh;
    innerPillar: THREE.Mesh;
    petals: { mesh: THREE.Mesh; dx: number; dz: number; speed: number; baseY: number }[];
  };
  summonedWeaponFx?: {
    ln: number;
    baseScale: number;
    primary: THREE.Object3D;
    secondary?: THREE.Object3D;
    halo?: THREE.Object3D;
    pillar?: THREE.Object3D;
    subs?: { mesh: THREE.Object3D; dx: number; dy: number; dz: number; spin: number; phase: number }[];
  };
  skillSigFx?: {
    ln: number;
    slot: 's1' | 's2';
    baseScale: number;
    spinRing: boolean;
    core: THREE.Object3D;
    ring?: THREE.Object3D;
    subs: {
      mesh: THREE.Object3D;
      kind: 'orbit' | 'rise' | 'drop' | 'lunge' | 'snapIn' | 'erupt';
      baseX: number;
      baseY: number;
      baseZ: number;
      bsx: number;
      bsy: number;
      bsz: number;
      rad: number;
      phase: number;
      spin: number;
      travel: number;
    }[];
  };
  disposeGroup?: boolean;
}

export interface ParticleItem {
  m: THREE.Mesh;
  vx: number;
  vy: number;
  vz: number;
  l: number;
  maxL?: number;
  grav?: number;
  drag?: number;
  spin?: number;
  floor?: number;
  baseOp?: number;
}

/**
 * Builds a tapered crescent blade mesh in the XZ plane so slashes look razor-sharp
 * and dynamic rather than uniform flat ring arcs.
 */
function buildCrescentSlashGeo(
  outerR: number,
  maxWidth: number,
  sweepRad: number,
  segments: number
): THREE.BufferGeometry {
  const segs = Math.max(8, segments);
  const isFull = sweepRad >= Math.PI * 1.95;
  const startAng = isFull ? 0 : -Math.PI / 2 - sweepRad * 0.5;
  const positions: number[] = [];
  const indices: number[] = [];

  for (let i = 0; i <= segs; i++) {
    const u = i / segs;
    const ang = startAng + u * sweepRad;
    const cos = Math.cos(ang);
    const sin = Math.sin(ang);

    // Taper smoothly from 0 at tail -> full thickness near leading 68% -> sharp tip
    const profile = isFull
      ? 0.42 + 0.58 * Math.pow(Math.sin(u * Math.PI), 0.7)
      : Math.pow(Math.sin(u * Math.PI), 0.65) * (0.45 + 0.55 * u);
    const w = Math.max(0.004, maxWidth * profile);
    const rOut = outerR;
    const rIn = Math.max(0.04, outerR - w);

    // XZ plane (y = 0)
    positions.push(cos * rIn, 0, -sin * rIn);
    positions.push(cos * rOut, 0, -sin * rOut);

    if (i < segs) {
      const b = i * 2;
      indices.push(b, b + 1, b + 2);
      indices.push(b + 1, b + 3, b + 2);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

export class FxSystem {
  public fx: FxItem[] = [];
  public ps: ParticleItem[] = [];
  public maxParticles = 165;
  public maxFx = 100;
  private scene: THREE.Scene;
  private boxGeo = gBox(1, 1, 1);
  private sphGeo = gIco(1, 0);
  private cylGeo = gCyl(0.5, 0.5, 1, 6);
  private octGeo = new THREE.OctahedronGeometry(1, 0);
  private sharedGeos: Set<THREE.BufferGeometry>;
  private ringGeoCache = new Map<string, THREE.RingGeometry>();
  private cultTexCache: Partial<Record<'bagua' | 'lotus' | 'petal' | 'veil', THREE.CanvasTexture>> = {};
  private cultGeoCache: Record<string, THREE.BufferGeometry> = {};
  private basicMatPool: THREE.MeshBasicMaterial[] = [];
  private pbrMatPool: THREE.MeshStandardMaterial[] = [];
  private meshPool: THREE.Mesh[] = [];
  private gimmickZones = new Map<
    string,
    {
      grp: THREE.Group;
      kind: 'fire_pool' | 'storm_field' | 'seal_bell' | 'herb_mist';
      radius: number;
      y: number;
      rem: number;
      maxLife: number;
      ring?: THREE.Object3D;
      dome?: THREE.Mesh;
      disc?: THREE.Mesh;
      sparkCd: number;
      age: number;
    }
  >();
  private gimmickCompanions = new Map<
    string,
    {
      grp: THREE.Group;
      head: THREE.Group;
      kind: 'turret' | 'drone' | 'swords';
      baseY: number;
      rem: number;
      maxLife: number;
      age: number;
      recoil: number;
      targetYaw: number;
    }
  >();

  constructor(scene: THREE.Scene) {
    this.scene = scene;
    this.sharedGeos = new Set([this.boxGeo, this.sphGeo, this.cylGeo, this.octGeo]);
  }

  private getCultSharedGeo(
    key: string,
    factory: () => THREE.BufferGeometry
  ): THREE.BufferGeometry {
    let geo = this.cultGeoCache[key];
    if (!geo) {
      geo = factory();
      this.cultGeoCache[key] = geo;
      this.sharedGeos.add(geo);
    }
    return geo;
  }

  public getCultivationTexture(kind: 'bagua' | 'lotus' | 'petal' | 'veil'): THREE.CanvasTexture {
    const cached = this.cultTexCache[kind];
    if (cached) return cached;

    const canvas = document.createElement('canvas');
    if (kind === 'bagua') {
      canvas.width = 256;
      canvas.height = 256;
      const ctx = canvas.getContext('2d')!;
      const cx = 128;
      const cy = 128;
      ctx.clearRect(0, 0, 256, 256);

      const radial = ctx.createRadialGradient(cx, cy, 12, cx, cy, 124);
      radial.addColorStop(0, 'rgba(255,255,255,0.28)');
      radial.addColorStop(0.55, 'rgba(255,255,255,0.08)');
      radial.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = radial;
      ctx.beginPath();
      ctx.arc(cx, cy, 124, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = 'rgba(255,255,255,0.95)';
      ctx.fillStyle = 'rgba(255,255,255,0.95)';
      ctx.lineWidth = 2.8;
      ctx.beginPath();
      ctx.arc(cx, cy, 118, 0, Math.PI * 2);
      ctx.stroke();

      ctx.lineWidth = 1.6;
      ctx.globalAlpha = 0.72;
      ctx.beginPath();
      ctx.arc(cx, cy, 96, 0, Math.PI * 2);
      ctx.stroke();

      // 8 Bagua trigram dashes
      ctx.lineWidth = 2.5;
      for (let i = 0; i < 8; i++) {
        const ang = (i / 8) * Math.PI * 2;
        ctx.save();
        ctx.translate(cx, cy);
        ctx.rotate(ang);
        for (let b = 0; b < 3; b++) {
          const r = 101 + b * 5.2;
          const broken = ((i >> b) & 1) === 1;
          ctx.globalAlpha = 0.88;
          ctx.beginPath();
          if (broken) {
            ctx.moveTo(-11, -r);
            ctx.lineTo(-2.5, -r);
            ctx.moveTo(2.5, -r);
            ctx.lineTo(11, -r);
          } else {
            ctx.moveTo(-11, -r);
            ctx.lineTo(11, -r);
          }
          ctx.stroke();
        }
        ctx.restore();
      }

      // Octagram lattice
      ctx.globalAlpha = 0.56;
      ctx.lineWidth = 1.5;
      for (let pass = 0; pass < 2; pass++) {
        ctx.beginPath();
        for (let k = 0; k <= 4; k++) {
          const a = (k / 4) * Math.PI * 2 + pass * (Math.PI / 4);
          const x = cx + Math.cos(a) * 86;
          const y = cy + Math.sin(a) * 86;
          if (k === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.stroke();
      }

      // Inner Taiji emblem
      ctx.globalAlpha = 0.72;
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.arc(cx, cy, 42, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(cx, cy - 21, 21, -Math.PI / 2, Math.PI / 2, false);
      ctx.arc(cx, cy + 21, 21, -Math.PI / 2, Math.PI / 2, true);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(cx, cy - 21, 4.2, 0, Math.PI * 2);
      ctx.arc(cx, cy + 21, 4.2, 0, Math.PI * 2);
      ctx.fill();
    } else if (kind === 'lotus') {
      canvas.width = 192;
      canvas.height = 192;
      const ctx = canvas.getContext('2d')!;
      const cx = 96;
      const cy = 96;
      ctx.clearRect(0, 0, 192, 192);
      ctx.strokeStyle = 'rgba(255,255,255,0.95)';
      ctx.fillStyle = 'rgba(255,255,255,0.9)';

      const rg = ctx.createRadialGradient(cx, cy, 8, cx, cy, 90);
      rg.addColorStop(0, 'rgba(255,255,255,0.34)');
      rg.addColorStop(0.65, 'rgba(255,255,255,0.12)');
      rg.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = rg;
      ctx.beginPath();
      ctx.arc(cx, cy, 90, 0, Math.PI * 2);
      ctx.fill();

      ctx.lineWidth = 2.2;
      ctx.globalAlpha = 0.88;
      ctx.beginPath();
      ctx.arc(cx, cy, 84, 0, Math.PI * 2);
      ctx.stroke();
      ctx.lineWidth = 1.4;
      ctx.globalAlpha = 0.65;
      ctx.beginPath();
      ctx.arc(cx, cy, 52, 0, Math.PI * 2);
      ctx.stroke();

      // 8 outer + 8 inner curved lotus petals
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2;
        ctx.save();
        ctx.translate(cx, cy);
        ctx.rotate(a);
        ctx.globalAlpha = 0.72;
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.moveTo(0, -30);
        ctx.quadraticCurveTo(18, -56, 0, -86);
        ctx.quadraticCurveTo(-18, -56, 0, -30);
        ctx.stroke();

        ctx.rotate(Math.PI / 8);
        ctx.globalAlpha = 0.48;
        ctx.lineWidth = 1.3;
        ctx.beginPath();
        ctx.moveTo(0, -24);
        ctx.quadraticCurveTo(12, -46, 0, -70);
        ctx.quadraticCurveTo(-12, -46, 0, -24);
        ctx.stroke();
        ctx.restore();
      }
    } else if (kind === 'petal') {
      canvas.width = 64;
      canvas.height = 192;
      const ctx = canvas.getContext('2d')!;
      ctx.clearRect(0, 0, 64, 192);
      const grad = ctx.createRadialGradient(32, 98, 4, 32, 96, 86);
      grad.addColorStop(0, 'rgba(255,255,255,0.96)');
      grad.addColorStop(0.42, 'rgba(255,255,255,0.52)');
      grad.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.moveTo(32, 8);
      ctx.quadraticCurveTo(56, 94, 32, 184);
      ctx.quadraticCurveTo(8, 94, 32, 8);
      ctx.fill();

      ctx.strokeStyle = 'rgba(255,255,255,0.95)';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(32, 16);
      ctx.lineTo(32, 174);
      ctx.stroke();
    } else {
      canvas.width = 64;
      canvas.height = 128;
      const ctx = canvas.getContext('2d')!;
      ctx.clearRect(0, 0, 64, 128);
      const grad = ctx.createLinearGradient(0, 0, 0, 128);
      grad.addColorStop(0, 'rgba(255,255,255,0)');
      grad.addColorStop(0.28, 'rgba(255,255,255,0.28)');
      grad.addColorStop(0.76, 'rgba(255,255,255,0.68)');
      grad.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, 64, 128);
    }

    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.needsUpdate = true;
    this.cultTexCache[kind] = tex;
    return tex;
  }

  private getSharedRingGeo(innerRatio: number, segments: number): THREE.RingGeometry {
    const key = `${innerRatio.toFixed(3)}|${segments}`;
    let geo = this.ringGeoCache.get(key);
    if (!geo) {
      geo = new THREE.RingGeometry(innerRatio, 1.0, segments);
      this.ringGeoCache.set(key, geo);
      this.sharedGeos.add(geo);
    }
    return geo;
  }

  private getSharedOctGeo(detail = 0): THREE.BufferGeometry {
    if (detail <= 0) return this.octGeo;
    return this.getCultSharedGeo(`prim_oct_${detail}`, () => new THREE.OctahedronGeometry(1, detail));
  }

  private getSharedConeGeo(radialSegments: number, openEnded = false): THREE.BufferGeometry {
    return this.getCultSharedGeo(
      `prim_cone_${radialSegments}_${openEnded ? 1 : 0}`,
      () => new THREE.ConeGeometry(1, 1, radialSegments, 1, openEnded)
    );
  }

  private getSharedCylGeo(
    rTop: number,
    rBot: number,
    radialSegments: number,
    openEnded = false
  ): { geo: THREE.BufferGeometry; radiusScale: number } {
    if (rBot <= 1e-5) {
      const geo = this.getCultSharedGeo(
        `prim_cyl_inv_${radialSegments}_${openEnded ? 1 : 0}`,
        () => new THREE.CylinderGeometry(1, 0, 1, radialSegments, 1, openEnded)
      );
      return { geo, radiusScale: Math.max(1e-4, rTop) };
    }
    const ratio = rTop / rBot;
    const geo = this.getCultSharedGeo(
      `prim_cyl_${ratio.toFixed(3)}_${radialSegments}_${openEnded ? 1 : 0}`,
      () => new THREE.CylinderGeometry(ratio, 1, 1, radialSegments, 1, openEnded)
    );
    return { geo, radiusScale: rBot };
  }

  private getSharedTorusGeo(
    radius: number,
    tube: number,
    radialSegments: number,
    tubularSegments: number,
    arc = Math.PI * 2
  ): THREE.BufferGeometry {
    const tubeRatio = radius > 1e-5 ? tube / radius : tube;
    const arcKey = Math.abs(arc - Math.PI * 2) < 1e-4 ? 'full' : arc.toFixed(3);
    return this.getCultSharedGeo(
      `prim_torus_${tubeRatio.toFixed(4)}_${radialSegments}_${tubularSegments}_${arcKey}`,
      () => new THREE.TorusGeometry(1, tubeRatio, radialSegments, tubularSegments, arc)
    );
  }

  private getSharedBladeGeo(): THREE.BufferGeometry {
    return this.getCultSharedGeo('emfx_blade_unit', () => this.buildSharpBladeGeo(1.0, 1.0));
  }

  private getSharedDiamondGeo(): THREE.BufferGeometry {
    return this.getCultSharedGeo('emfx_diamond_unit', () => this.buildDiamondPlateGeo(1.0, 1.0));
  }

  private getCuteStarGeo(): THREE.BufferGeometry {
    return this.getCultSharedGeo('cute_sparkle_star_4pt', () => {
      const sh = new THREE.Shape();
      const outer = 1.0;
      const inner = 0.28;
      for (let i = 0; i < 8; i++) {
        const ang = (i / 8) * Math.PI * 2 - Math.PI / 2;
        const r = i % 2 === 0 ? outer : inner;
        const px = Math.cos(ang) * r;
        const py = Math.sin(ang) * r;
        if (i === 0) sh.moveTo(px, py);
        else sh.lineTo(px, py);
      }
      sh.closePath();
      const g = new THREE.ShapeGeometry(sh, 1);
      g.center();
      return g;
    });
  }

  private getCuteHeartGeo(): THREE.BufferGeometry {
    return this.getCultSharedGeo('cute_heart_flat', () => {
      const sh = new THREE.Shape();
      sh.moveTo(0, -0.82);
      sh.bezierCurveTo(0.85, -0.18, 1.02, 0.72, 0.45, 0.84);
      sh.bezierCurveTo(0.18, 0.89, 0.04, 0.68, 0, 0.5);
      sh.bezierCurveTo(-0.04, 0.68, -0.18, 0.89, -0.45, 0.84);
      sh.bezierCurveTo(-1.02, 0.72, -0.85, -0.18, 0, -0.82);
      const g = new THREE.ShapeGeometry(sh, 6);
      g.center();
      return g;
    });
  }

  private getCutePetalGeo(): THREE.BufferGeometry {
    return this.getCultSharedGeo('cute_blossom_petal', () => {
      const sh = new THREE.Shape();
      sh.moveTo(0, -0.9);
      sh.quadraticCurveTo(0.68, -0.1, 0.34, 0.78);
      sh.quadraticCurveTo(0, 0.52, 0, 0.92);
      sh.quadraticCurveTo(0, 0.52, -0.34, 0.78);
      sh.quadraticCurveTo(-0.68, -0.1, 0, -0.9);
      const g = new THREE.ShapeGeometry(sh, 5);
      g.center();
      return g;
    });
  }

  private acquireBasicMat(
    color: number,
    opacity: number,
    opts?: { side?: THREE.Side; polyOffset?: boolean; pf?: number; pu?: number }
  ): THREE.MeshBasicMaterial {
    const side = opts?.side ?? THREE.FrontSide;
    const polyOffset = !!opts?.polyOffset;
    const pf = opts?.pf ?? 0;
    const pu = opts?.pu ?? 0;
    const pooled = this.basicMatPool.pop();
    if (pooled) {
      pooled.color.setHex(color);
      pooled.opacity = opacity;
      pooled.transparent = true;
      pooled.depthWrite = false;
      pooled.side = side;
      pooled.polygonOffset = polyOffset;
      pooled.polygonOffsetFactor = pf;
      pooled.polygonOffsetUnits = pu;
      pooled.blending = THREE.NormalBlending;
      return pooled;
    }
    return new THREE.MeshBasicMaterial({
      color,
      transparent: true,
      opacity,
      side,
      depthWrite: false,
      polygonOffset: polyOffset,
      polygonOffsetFactor: pf,
      polygonOffsetUnits: pu,
    });
  }

  private acquirePbrParticleMat(
    color: number,
    emissive: number,
    roughness: number,
    metalness: number
  ): THREE.MeshStandardMaterial {
    const pooled = this.pbrMatPool.pop();
    if (pooled) {
      pooled.color.setHex(color);
      pooled.emissive.setHex(emissive);
      pooled.emissiveIntensity = emissive > 0 ? 0.88 : 0;
      pooled.roughness = roughness;
      pooled.metalness = metalness;
      return pooled;
    }
    return pbrMat(color, emissive, { roughness, metalness, unique: true });
  }

  private acquirePooledMesh(geo: THREE.BufferGeometry, mat: THREE.Material): THREE.Mesh {
    const m = this.meshPool.pop();
    if (m) {
      m.geometry = geo;
      m.material = mat;
      m.rotation.order = 'XYZ';
      m.rotation.set(0, 0, 0);
      m.scale.set(1, 1, 1);
      m.castShadow = false;
      m.receiveShadow = false;
      m.renderOrder = 0;
      m.visible = true;
      return m;
    }
    return new THREE.Mesh(geo, mat);
  }

  private recycleOrDisposeMesh(m: THREE.Mesh): void {
    const rawMat = m.material;
    const mats = Array.isArray(rawMat) ? rawMat : [rawMat];
    for (let i = 0; i < mats.length; i++) {
      const mat = mats[i];
      if (!mat || mat.userData?.sharedMat) continue;
      if (
        mat instanceof THREE.MeshBasicMaterial &&
        !mat.map &&
        !mat.userData?.baseOp &&
        this.basicMatPool.length < 220
      ) {
        mat.opacity = 1;
        this.basicMatPool.push(mat);
      } else if (
        mat instanceof THREE.MeshStandardMaterial &&
        !mat.map &&
        this.pbrMatPool.length < 90
      ) {
        this.pbrMatPool.push(mat);
      } else {
        mat.dispose();
      }
    }
    if (m.geometry && !this.sharedGeos.has(m.geometry)) {
      m.geometry.dispose();
    } else if (m.children.length === 0 && this.meshPool.length < 220) {
      m.rotation.order = 'XYZ';
      m.rotation.set(0, 0, 0);
      m.scale.set(1, 1, 1);
      m.renderOrder = 0;
      this.meshPool.push(m);
    }
  }

  public dispose(): void {
    this.clear();
    this.meshPool.length = 0;
    for (let i = 0; i < this.basicMatPool.length; i++) this.basicMatPool[i].dispose();
    this.basicMatPool.length = 0;
    for (let i = 0; i < this.pbrMatPool.length; i++) this.pbrMatPool[i].dispose();
    this.pbrMatPool.length = 0;
    this.sharedGeos.forEach((g) => g.dispose());
    this.sharedGeos.clear();
    this.ringGeoCache.clear();
    this.cultGeoCache = {};
    for (const k of Object.keys(this.cultTexCache) as (keyof typeof this.cultTexCache)[]) {
      this.cultTexCache[k]?.dispose();
    }
    this.cultTexCache = {};
  }

  private spawnParticle(
    geo: THREE.BufferGeometry,
    x: number,
    y: number,
    z: number,
    c: number,
    em: number,
    sx: number,
    sy: number,
    sz: number,
    vx: number,
    vy: number,
    vz: number,
    l: number,
    opts?: {
      roughness?: number;
      metalness?: number;
      opacity?: number;
      grav?: number;
      drag?: number;
      spin?: number;
      floor?: number;
      rx?: number;
      ry?: number;
      rz?: number;
    }
  ): THREE.Mesh | null {
    if (this.ps.length >= this.maxParticles) return null;
    const op = opts?.opacity;
    const mat =
      op != null && op < 1
        ? this.acquireBasicMat(c, op)
        : this.acquirePbrParticleMat(c, em, opts?.roughness ?? 0.55, opts?.metalness ?? 0.08);
    const m = this.acquirePooledMesh(geo, mat);
    m.position.set(x, y, z);
    m.scale.set(sx, sy, sz);
    m.rotation.set(opts?.rx ?? rnd(0, Math.PI), opts?.ry ?? rnd(0, Math.PI), opts?.rz ?? rnd(0, Math.PI));
    m.castShadow = false;
    m.receiveShadow = false;
    if (op != null && op < 1) m.renderOrder = 4;
    this.scene.add(m);
    this.ps.push({
      m,
      vx,
      vy,
      vz,
      l,
      maxL: l,
      grav: opts?.grav,
      drag: opts?.drag,
      spin: opts?.spin,
      floor: opts?.floor,
      baseOp: op != null && op < 1 ? op : undefined,
    });
    return m;
  }

  public burst(x: number, y: number, z: number, c: number, n: number, v: number, sz: number): void {
    const capN = this.maxParticles < 80 ? 3 : this.maxParticles < 120 ? 5 : 7;
    const count = Math.min(n, capN);
    const speed = v * 1.32;
    const baseSz = Math.min(sz, 0.048) * 0.54;
    const psCap = Math.max(12, this.maxParticles - 10);
    for (let i = 0; i < count && this.ps.length < psCap; i++) {
      const s = baseSz * rnd(0.58, 1.2);
      const ang = rnd(0, Math.PI * 2);
      const hSpd = speed * rnd(0.5, 1.18);
      this.spawnParticle(
        this.octGeo,
        x + rnd(-0.02, 0.02),
        y + rnd(-0.015, 0.03),
        z + rnd(-0.02, 0.02),
        i % 3 === 0 ? 0xfff6dc : c,
        c,
        s * 0.52,
        s * 1.55,
        s * 0.52,
        Math.cos(ang) * hSpd,
        rnd(speed * 0.3, speed * 1.1),
        Math.sin(ang) * hSpd,
        rnd(0.11, 0.2),
        { opacity: 0.95, grav: 15.5, drag: 8.4, spin: 16 }
      );
    }
  }

  public hitImpact(x: number, y: number, z: number, c: number, power = 1, yaw = 0): void {
    const pw = Math.max(0.52, Math.min(1.22, power));
    if (this.fx.length < this.maxFx) {
      this.flash(x, y, z, 0xfff8e2, 0.11 * pw, 0.065, this.octGeo);
      this.flash(x, y, z, c, 0.18 * pw, 0.085, this.octGeo);
      this.softRing(x, y, z, c, 0.075 * pw, 1.95 * pw, 0.11, 0.82, -Math.PI * 0.36, yaw, 0.8);
      if (pw >= 1.0) {
        this.softRing(x, y + 0.02, z, 0xfff8dc, 0.055 * pw, 2.35 * pw, 0.14, 0.78, -Math.PI * 0.5, yaw, 0.86);
      }

      // Sharp X-cross impact flare + bright cute sparkle star aligned along attack angle
      const starGrp = new THREE.Group();
      starGrp.position.set(x, y, z);
      starGrp.rotation.y = yaw;
      starGrp.scale.setScalar(0.55 * pw);
      this.scene.add(starGrp);

      const bladeGeo = this.getCultSharedGeo('impactCrossBladeGeo', () => this.buildDiamondPlateGeo(0.08, 0.44));
      for (let bIdx = 0; bIdx < 2; bIdx++) {
        const tilt = bIdx === 0 ? 0.68 : -0.68;
        const outerM = new THREE.Mesh(
          bladeGeo,
          new THREE.MeshBasicMaterial({
            color: bIdx === 0 ? c : 0xfff4cf,
            transparent: true,
            opacity: 0.92,
            side: THREE.DoubleSide,
            depthWrite: false,
            blending: THREE.AdditiveBlending,
          })
        );
        outerM.rotation.z = tilt;
        outerM.renderOrder = 6;
        starGrp.add(outerM);
      }
      const centerStar = new THREE.Mesh(
        this.getCuteStarGeo(),
        new THREE.MeshBasicMaterial({
          color: pw >= 1.02 ? 0xfffbe6 : c,
          transparent: true,
          opacity: 0.94,
          side: THREE.DoubleSide,
          depthWrite: false,
          blending: THREE.AdditiveBlending,
        })
      );
      centerStar.scale.setScalar(pw >= 1.02 ? 0.28 : 0.2);
      centerStar.renderOrder = 7;
      starGrp.add(centerStar);
      this.fx.push({
        m: starGrp,
        l: pw >= 1.02 ? 0.12 : 0.095,
        t: pw >= 1.02 ? 0.12 : 0.095,
        disposeGroup: true,
        hitStar: { baseScale: 0.55 * pw, spin: pw >= 1.02 ? 4.4 : 3.4 },
      });
    }
    const nSparks = Math.round(3 + pw * 1.5);
    const spd = 2.15 * pw;
    const psCap = Math.max(12, this.maxParticles - 10);
    for (let i = 0; i < nSparks && this.ps.length < psCap; i++) {
      const ang = yaw + (i / nSparks) * Math.PI * 2 + rnd(-0.22, 0.22);
      const hSpd = spd * rnd(0.62, 1.2);
      const s = 0.017 * pw * rnd(0.75, 1.15);
      this.spawnParticle(
        this.octGeo,
        x,
        y,
        z,
        i % 2 === 0 ? 0xfff8e0 : c,
        c,
        s * 0.46,
        s * 1.78,
        s * 0.46,
        Math.sin(ang) * hSpd,
        rnd(spd * 0.24, spd * 0.88),
        Math.cos(ang) * hSpd,
        rnd(0.1, 0.16),
        { opacity: 0.96, grav: 15.2, drag: 8.6, spin: 16 }
      );
    }
  }

  private softRing(
    x: number,
    y: number,
    z: number,
    c: number,
    startScale: number,
    grow: number,
    dur: number,
    maxOp: number,
    tiltX = -Math.PI / 2,
    tiltZ = 0,
    innerRatio = 0.82
  ): void {
    if (this.fx.length > this.maxFx + 5) return;
    const ring = this.acquirePooledMesh(
      this.getSharedRingGeo(innerRatio, 18),
      this.acquireBasicMat(c, maxOp, { side: THREE.DoubleSide, polyOffset: true, pf: -2, pu: -2 })
    );
    ring.rotation.order = 'YXZ';
    ring.rotation.x = tiltX;
    ring.rotation.z = tiltZ;
    ring.position.set(x, y, z);
    ring.scale.setScalar(startScale);
    ring.renderOrder = 3;
    this.scene.add(ring);
    this.fx.push({
      m: ring,
      l: dur,
      t: dur,
      wind: {
        kind: 'ring',
        vx: 0,
        vy: 0,
        vz: 0,
        maxOp,
        sx: startScale,
        sy: startScale,
        sz: startScale,
        grow,
        spin: 0.75,
      },
    });
  }

  public waterScoopFx(x: number, y: number, z: number): void {
    this.softRing(x, y, z, 0x9ef0ff, 0.075, 1.55, 0.34, 0.52, -Math.PI / 2, 0, 0.84);
    this.softRing(x, y + 0.01, z, 0xe2fbff, 0.05, 1.35, 0.26, 0.44, -Math.PI / 2, 0, 0.86);
    for (let i = 0; i < 5; i++) {
      const ang = rnd(0, Math.PI * 2);
      const spd = rnd(0.28, 0.62);
      const s = rnd(0.017, 0.028);
      this.spawnParticle(
        this.sphGeo,
        x + Math.cos(ang) * 0.035,
        y + 0.03,
        z + Math.sin(ang) * 0.035,
        i % 2 === 0 ? 0x62e2ff : 0xdaf9ff,
        0x1896c8,
        s,
        s * 1.15,
        s,
        Math.cos(ang) * spd,
        rnd(0.75, 1.25),
        Math.sin(ang) * spd,
        rnd(0.22, 0.34),
        { opacity: 0.85, grav: 7.8, floor: y, spin: 2 }
      );
    }
    for (let i = 0; i < 2; i++) {
      const s = rnd(0.022, 0.034);
      this.spawnParticle(
        this.sphGeo,
        x + rnd(-0.06, 0.06),
        y + 0.05,
        z + rnd(-0.06, 0.06),
        0xc8f6ff,
        0x4ac8f0,
        s,
        s,
        s,
        rnd(-0.1, 0.1),
        rnd(0.45, 0.72),
        rnd(-0.1, 0.1),
        rnd(0.28, 0.42),
        { opacity: 0.36, grav: -0.6, drag: 3.4, spin: 1, floor: y }
      );
    }
  }

  public earthDigFx(x: number, y: number, z: number, awayX = 0, awayZ = 0): void {
    this.softRing(x, 0.045, z, 0xc9a574, 0.08, 1.45, 0.25, 0.28, -Math.PI / 2, 0, 0.84);
    const soilCols = [0x7a502c, 0x946438, 0x5c3a1e, 0xa87846];
    for (let i = 0; i < 5; i++) {
      const ang = rnd(0, Math.PI * 2);
      const spd = rnd(0.35, 0.82);
      const s = rnd(0.022, 0.038);
      const col = soilCols[i % soilCols.length];
      this.spawnParticle(
        i % 2 === 0 ? this.sphGeo : this.boxGeo,
        x + rnd(-0.04, 0.04),
        y + 0.02,
        z + rnd(-0.04, 0.04),
        col,
        0x1a0f06,
        s * rnd(0.88, 1.18),
        s * rnd(0.75, 1.0),
        s * rnd(0.88, 1.15),
        Math.cos(ang) * spd + awayX * 0.25,
        rnd(0.95, 1.55),
        Math.sin(ang) * spd + awayZ * 0.25,
        rnd(0.24, 0.38),
        { roughness: 0.94, metalness: 0, grav: 12.2, spin: 8 }
      );
    }
    for (let i = 0; i < 2; i++) {
      const s = rnd(0.032, 0.048);
      this.spawnParticle(
        this.sphGeo,
        x + rnd(-0.06, 0.06),
        y + 0.04,
        z + rnd(-0.06, 0.06),
        0xcfb082,
        0x44321c,
        s,
        s * 0.72,
        s,
        rnd(-0.22, 0.22),
        rnd(0.26, 0.48),
        rnd(-0.22, 0.22),
        rnd(0.22, 0.34),
        { opacity: 0.34, grav: 0.4, drag: 5.5, spin: 1.2 }
      );
    }
  }

  public woodChopFx(x: number, y: number, z: number, workerX: number, workerZ: number, treeX: number, treeZ: number): void {
    const yaw = Math.atan2(x - workerX, z - workerZ);
    this.slash(x, y, z, yaw, 0xffdf94, 0.52, 0.32, 1.5);
    const chipCols = [0xe4bd7e, 0xc78f4d, 0x85532a];
    for (let i = 0; i < 5; i++) {
      const side = i % 2 === 0 ? 1 : -1;
      const spread = yaw + side * rnd(0.65, 1.7);
      const spd = rnd(0.6, 1.2);
      const s = rnd(0.017, 0.028);
      this.spawnParticle(
        this.boxGeo,
        x,
        y + rnd(-0.025, 0.035),
        z,
        chipCols[i % chipCols.length],
        0x2e1a08,
        s * 1.85,
        s * 0.5,
        s * 0.7,
        Math.sin(spread) * spd,
        rnd(0.75, 1.35),
        Math.cos(spread) * spd,
        rnd(0.24, 0.38),
        { roughness: 0.85, grav: 11.2, spin: 12 }
      );
    }
    const leafCols = [0x5ab85c, 0x82d66a, 0x439649];
    for (let i = 0; i < 2; i++) {
      const s = rnd(0.022, 0.032);
      this.spawnParticle(
        this.boxGeo,
        treeX + rnd(-0.18, 0.18),
        rnd(0.66, 0.82),
        treeZ + rnd(-0.18, 0.18),
        leafCols[i % leafCols.length],
        0x154018,
        s * 1.35,
        s * 0.25,
        s * 0.85,
        rnd(-0.28, 0.28),
        rnd(0.04, 0.24),
        rnd(-0.28, 0.28),
        rnd(0.42, 0.62),
        { roughness: 0.75, grav: 1.8, drag: 4.2, spin: 4.5 }
      );
    }
  }

  public stoneMineFx(x: number, y: number, z: number, workerX: number, workerZ: number): void {
    const outYaw = Math.atan2(workerX - x, workerZ - z);
    this.softRing(x, y - 0.04, z, 0x8aeaff, 0.065, 1.65, 0.19, 0.46, -Math.PI / 2, 0, 0.85);
    const sparkCols = [0xfff6b0, 0xffffff, 0x72ebff, 0xffd252];
    for (let i = 0; i < 5; i++) {
      const ang = outYaw + rnd(-1.4, 1.4);
      const spd = rnd(0.95, 1.65);
      const s = rnd(0.014, 0.022);
      const col = sparkCols[i % sparkCols.length];
      this.spawnParticle(
        this.octGeo,
        x,
        y,
        z,
        col,
        col,
        s,
        s * 1.4,
        s,
        Math.sin(ang) * spd,
        rnd(0.85, 1.55),
        Math.cos(ang) * spd,
        rnd(0.15, 0.24),
        { roughness: 0.2, metalness: 0.4, grav: 7.5, drag: 3.2, spin: 14 }
      );
    }
    const rockCols = [0x888e96, 0x676d75, 0x56d0ee];
    for (let i = 0; i < 3; i++) {
      const ang = rnd(0, Math.PI * 2);
      const spd = rnd(0.45, 0.95);
      const s = rnd(0.02, 0.032);
      this.spawnParticle(
        this.octGeo,
        x + rnd(-0.03, 0.03),
        y,
        z + rnd(-0.03, 0.03),
        rockCols[i % rockCols.length],
        i === 2 ? 0x167492 : 0x101418,
        s * 1.1,
        s * 0.85,
        s,
        Math.sin(ang) * spd,
        rnd(0.7, 1.28),
        Math.cos(ang) * spd,
        rnd(0.22, 0.35),
        { roughness: 0.88, grav: 12.2, spin: 10 }
      );
    }
  }

  public farmTendFx(x: number, y: number, z: number, mode: 'hoe' | 'harvest' | 'fertilize', yaw = 0): void {
    if (mode === 'harvest') {
      this.slash(x, y + 0.04, z, yaw, 0xffe680, 0.16, 0.38, 1.85);
      for (let i = 0; i < 4; i++) {
        const ang = rnd(0, Math.PI * 2);
        const spd = rnd(0.28, 0.68);
        const s = rnd(0.018, 0.028);
        const isGold = i % 2 === 0;
        this.spawnParticle(
          isGold ? this.octGeo : this.boxGeo,
          x + rnd(-0.06, 0.06),
          y,
          z + rnd(-0.06, 0.06),
          isGold ? 0xffe066 : 0x68e080,
          isGold ? 0x806010 : 0x1a5e28,
          isGold ? s : s * 1.35,
          isGold ? s : s * 0.32,
          s,
          Math.cos(ang) * spd,
          rnd(0.45, 0.9),
          Math.sin(ang) * spd,
          rnd(0.24, 0.38),
          { grav: isGold ? 2.4 : 3.2, drag: 3.8, spin: 7 }
        );
      }
      return;
    }

    if (mode === 'fertilize') {
      this.softRing(x, 0.09, z, 0x9ef8b8, 0.11, 1.45, 0.32, 0.3, -Math.PI / 2, 0, 0.85);
      for (let i = 0; i < 4; i++) {
        const ang = rnd(0, Math.PI * 2);
        const spd = rnd(0.18, 0.45);
        const s = rnd(0.017, 0.028);
        const col = i % 3 === 0 ? 0xf6eed6 : i % 3 === 1 ? 0x8ef5a8 : 0xffe884;
        this.spawnParticle(
          this.octGeo,
          x + rnd(-0.14, 0.14),
          y + rnd(0.06, 0.16),
          z + rnd(-0.14, 0.14),
          col,
          i % 3 === 0 ? 0x7a7054 : 0x267a42,
          s,
          s,
          s,
          Math.cos(ang) * spd,
          rnd(0.22, 0.52),
          Math.sin(ang) * spd,
          rnd(0.3, 0.46),
          { opacity: 0.75, grav: 1.6, drag: 3.4, spin: 4, floor: 0.1 }
        );
      }
      return;
    }

    this.softRing(x, 0.09, z, 0x82ec9a, 0.08, 1.4, 0.28, 0.26, -Math.PI / 2, 0, 0.85);
    for (let i = 0; i < 3; i++) {
      const ang = rnd(0, Math.PI * 2);
      const spd = rnd(0.24, 0.52);
      const s = rnd(0.018, 0.028);
      this.spawnParticle(
        this.sphGeo,
        x + rnd(-0.05, 0.05),
        y,
        z + rnd(-0.05, 0.05),
        i === 0 ? 0x805630 : 0x6a4424,
        0x1c1006,
        s,
        s * 0.85,
        s,
        Math.cos(ang) * spd,
        rnd(0.55, 0.95),
        Math.sin(ang) * spd,
        rnd(0.22, 0.34),
        { roughness: 0.94, grav: 10.5, spin: 6, floor: 0.09 }
      );
    }
    for (let i = 0; i < 2; i++) {
      const s = rnd(0.016, 0.024);
      this.spawnParticle(
        this.octGeo,
        x + rnd(-0.08, 0.08),
        y + 0.04,
        z + rnd(-0.08, 0.08),
        i === 0 ? 0x86f5a4 : 0xffe880,
        0x2e8244,
        s,
        s,
        s,
        rnd(-0.15, 0.15),
        rnd(0.48, 0.8),
        rnd(-0.15, 0.15),
        rnd(0.28, 0.4),
        { opacity: 0.82, grav: -0.9, drag: 3.0, spin: 5, floor: 0.09 }
      );
    }
  }

  public buildHammerFx(x: number, y: number, z: number): void {
    this.softRing(x, Math.max(0.06, y - 0.06), z, 0xffdc72, 0.065, 1.55, 0.21, 0.34, -Math.PI / 2, 0, 0.85);
    for (let i = 0; i < 4; i++) {
      const ang = rnd(0, Math.PI * 2);
      const spd = rnd(0.6, 1.2);
      const s = rnd(0.014, 0.023);
      const col = i % 2 === 0 ? 0xffe373 : 0xffaa38;
      this.spawnParticle(
        this.octGeo,
        x,
        y,
        z,
        col,
        col,
        s,
        s * 1.3,
        s,
        Math.cos(ang) * spd,
        rnd(0.65, 1.2),
        Math.sin(ang) * spd,
        rnd(0.16, 0.26),
        { roughness: 0.25, metalness: 0.3, grav: 8.2, drag: 3.0, spin: 12 }
      );
    }
    for (let i = 0; i < 2; i++) {
      const ang = rnd(0, Math.PI * 2);
      const spd = rnd(0.28, 0.6);
      const s = rnd(0.018, 0.026);
      this.spawnParticle(
        this.boxGeo,
        x + rnd(-0.03, 0.03),
        y,
        z + rnd(-0.03, 0.03),
        i === 0 ? 0xe6c388 : 0xc79a5b,
        0x36240c,
        s * 1.35,
        s * 0.45,
        s * 0.75,
        Math.cos(ang) * spd,
        rnd(0.35, 0.72),
        Math.sin(ang) * spd,
        rnd(0.22, 0.34),
        { roughness: 0.88, grav: 9.2, spin: 9 }
      );
    }
  }

  public buildCompleteFx(x: number, z: number): void {
    this.wave(x, z, 0xffe08a, 1.05);
    this.softRing(x, 0.22, z, 0xfff2ba, 0.16, 1.9, 0.34, 0.5, -Math.PI / 2, 0, 0.86);
    for (let i = 0; i < 9; i++) {
      const ang = (i / 9) * Math.PI * 2 + rnd(-0.14, 0.14);
      const spd = rnd(0.65, 1.35);
      const s = rnd(0.022, 0.038);
      const col = i % 3 === 0 ? 0xfff0a8 : i % 3 === 1 ? 0xffd24c : 0x9ef6d8;
      this.spawnParticle(
        this.octGeo,
        x + Math.cos(ang) * 0.14,
        0.52,
        z + Math.sin(ang) * 0.14,
        col,
        col,
        s,
        s,
        s,
        Math.cos(ang) * spd,
        rnd(1.0, 1.8),
        Math.sin(ang) * spd,
        rnd(0.32, 0.48),
        { roughness: 0.22, metalness: 0.35, grav: 5.5, drag: 2.4, spin: 8 }
      );
    }
  }

  public slash(
    x: number,
    y: number,
    z: number,
    yaw: number,
    c: number,
    tiltZ: number,
    r: number,
    sweepRad = 2.4
  ): void {
    if (this.fx.length > this.maxFx + 5) return;
    const g = grp(this.scene, x, y, z);
    g.rotation.y = yaw;
    const isFull = sweepRad >= Math.PI * 1.95;
    const clampedR = isFull ? Math.min(r * 0.66, 0.76) : Math.min(r * 0.68, 0.72);

    const bladeHolder = new THREE.Group();
    bladeHolder.rotation.order = 'ZXY';
    bladeHolder.rotation.z = tiltZ;
    g.add(bladeHolder);

    // Outer colored tapered crescent blade
    const outerGeo = buildCrescentSlashGeo(clampedR, clampedR * 0.22, sweepRad, isFull ? 22 : 14);
    const outerMesh = new THREE.Mesh(
      outerGeo,
      new THREE.MeshBasicMaterial({
        color: c,
        transparent: true,
        opacity: 0.9,
        side: THREE.DoubleSide,
        depthWrite: false,
        polygonOffset: true,
        polygonOffsetFactor: -2,
        polygonOffsetUnits: -2,
      })
    );
    outerMesh.renderOrder = 4;
    bladeHolder.add(outerMesh);

    // Inner razor-sharp bright highlight edge
    const coreGeo = buildCrescentSlashGeo(clampedR * 0.98, clampedR * 0.085, sweepRad * 0.9, isFull ? 20 : 12);
    const coreMesh = new THREE.Mesh(
      coreGeo,
      new THREE.MeshBasicMaterial({
        color: 0xfff9e6,
        transparent: true,
        opacity: 0.95,
        side: THREE.DoubleSide,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        polygonOffset: true,
        polygonOffsetFactor: -3,
        polygonOffsetUnits: -3,
      })
    );
    coreMesh.position.y = 0.004;
    coreMesh.renderOrder = 5;
    bladeHolder.add(coreMesh);

    g.scale.setScalar(0.76);
    const dur = isFull ? 0.125 : 0.095;
    this.fx.push({
      m: g,
      mt: outerMesh,
      l: dur,
      t: dur,
      arc: 1,
      slash: { spin: isFull ? 5.6 : 2.2, baseScale: 0.76, core: coreMesh },
    });
  }

  public arc(x: number, y: number, z: number, yaw: number, c: number, vertical: boolean | number, r: number): void {
    this.slash(x, y, z, yaw, c, vertical ? Math.PI * 0.48 : 0.14, r, 2.35);
  }

  public thrust(x: number, y: number, z: number, yaw: number, c: number, len = 0.95, w = 0.068): void {
    if (this.fx.length > this.maxFx + 5) return;
    const clampedLen = Math.min(len * 0.78, 0.94);
    const clampedW = Math.min(w, 0.075) * 0.68;
    const dx = Math.sin(yaw);
    const dz = Math.cos(yaw);
    const x0 = x + dx * (clampedLen * 0.28);
    const z0 = z + dz * (clampedLen * 0.28);

    const g = new THREE.Group();
    g.position.set(x0, y, z0);
    g.rotation.order = 'YXZ';
    g.rotation.y = yaw;
    g.scale.set(clampedW, clampedW, clampedLen * 0.56);
    this.scene.add(g);

    const spearGeo = this.getCultSharedGeo('thrustSpearGeo', () => {
      const cg = new THREE.ConeGeometry(1.0, 2.0, 6);
      cg.rotateX(Math.PI / 2);
      return cg;
    });
    const outer = new THREE.Mesh(
      spearGeo,
      new THREE.MeshBasicMaterial({
        color: c,
        transparent: true,
        opacity: 0.9,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      })
    );
    outer.renderOrder = 4;
    g.add(outer);

    const core = new THREE.Mesh(
      spearGeo,
      new THREE.MeshBasicMaterial({
        color: 0xfff9e8,
        transparent: true,
        opacity: 0.96,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      })
    );
    core.scale.set(0.45, 0.45, 0.92);
    core.position.z = 0.08;
    core.renderOrder = 5;
    g.add(core);

    const collarGeo = this.getSharedRingGeo(0.66, 14);
    const collar = new THREE.Mesh(
      collarGeo,
      new THREE.MeshBasicMaterial({
        color: c,
        transparent: true,
        opacity: 0.86,
        side: THREE.DoubleSide,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      })
    );
    collar.scale.set(1.9, 1.9, 1);
    collar.position.z = -0.35;
    collar.renderOrder = 5;
    g.add(collar);

    this.fx.push({
      m: g,
      l: 0.092,
      t: 0.092,
      thrust: {
        x0,
        y0: y,
        z0,
        dx: dx * clampedLen * 0.36,
        dz: dz * clampedLen * 0.36,
        sx: clampedW,
        sy: clampedW,
        sz: clampedLen * 0.56,
        collar,
      },
    });
  }

  public bolt(
    x0: number,
    y0: number,
    z0: number,
    x1: number,
    y1: number,
    z1: number,
    c: number,
    sz = 0.065,
    speed = 18,
    hitBurst = true,
    opts?: BoltOpts
  ): void {
    if (this.fx.length > this.maxFx + 8) return;
    const dx = x1 - x0;
    const dy = y1 - y0;
    const dz = z1 - z0;
    const dist = Math.hypot(dx, dy, dz);
    const kind: ProjectileKind = opts?.kind ?? 'lance';
    const arcH = opts?.arcH ?? (kind === 'disc' ? 0.06 : 0);
    const speedFactor = kind === 'cannon' || kind === 'lance' ? 1.28 : kind === 'arrow' ? 1.22 : 1.12;
    const effSpeed = Math.max(speed * speedFactor, 16);
    const dur = Math.max(0.072, Math.min(0.165, dist / effSpeed));
    const pw = Math.max(0.76, Math.min(1.55, sz / 0.065));
    const yaw = Math.atan2(dx, dz);

    const g = new THREE.Group();
    g.position.set(x0, y0, z0);
    g.lookAt(x1, y1, z1);
    g.scale.setScalar(pw * 0.72);
    this.scene.add(g);

    let spinGroup: THREE.Object3D | undefined;
    let rollSpin = 0;
    let yawSpin = 0;

    if (kind === 'arrow') {
      // Sleek razor arrowhead + slender shaft + 3-fin fletching + slipstream wake
      const headGeo = this.getCultSharedGeo('projArrowHeadGeo', () => {
        const cg = new THREE.ConeGeometry(0.052, 0.19, 4);
        cg.rotateX(Math.PI / 2);
        return cg;
      });
      const shaftGeo = this.getCultSharedGeo('projArrowShaftGeo', () => {
        const cg = new THREE.CylinderGeometry(0.011, 0.013, 0.34, 6);
        cg.rotateX(Math.PI / 2);
        return cg;
      });
      const finGeo = this.getCultSharedGeo('projArrowFinGeo', () =>
        this.buildSharpBladeGeo(0.22, 0.075)
      );
      const wakeGeo = this.getCultSharedGeo('projWakeConeGeo', () => {
        const cg = new THREE.ConeGeometry(0.048, 0.32, 6);
        cg.rotateX(-Math.PI / 2);
        return cg;
      });

      const spinner = new THREE.Group();
      g.add(spinner);
      spinGroup = spinner;
      rollSpin = 14;

      const headAura = new THREE.Mesh(
        headGeo,
        new THREE.MeshBasicMaterial({
          color: c,
          transparent: true,
          opacity: 0.94,
          depthWrite: false,
          blending: THREE.AdditiveBlending,
        })
      );
      headAura.position.z = 0.16;
      headAura.scale.set(1.18, 1.18, 1.12);
      headAura.renderOrder = 5;
      spinner.add(headAura);

      const headCore = new THREE.Mesh(
        headGeo,
        new THREE.MeshBasicMaterial({ color: 0xfffce6, transparent: true, opacity: 0.98, depthWrite: false })
      );
      headCore.position.z = 0.17;
      headCore.scale.set(0.58, 0.58, 0.92);
      headCore.renderOrder = 6;
      spinner.add(headCore);

      const shaft = new THREE.Mesh(
        shaftGeo,
        new THREE.MeshBasicMaterial({ color: 0xfff4cf, transparent: true, opacity: 0.95, depthWrite: false })
      );
      shaft.position.z = -0.02;
      shaft.renderOrder = 5;
      spinner.add(shaft);

      const finMat = new THREE.MeshBasicMaterial({
        color: c,
        transparent: true,
        opacity: 0.88,
        side: THREE.DoubleSide,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      });
      for (let fi = 0; fi < 2; fi++) {
        const fin = new THREE.Mesh(finGeo, fi === 0 ? finMat : finMat.clone());
        fin.position.z = -0.14;
        fin.rotation.z = fi === 0 ? 0 : Math.PI / 2;
        fin.renderOrder = 5;
        spinner.add(fin);
      }

      const wake = new THREE.Mesh(
        wakeGeo,
        new THREE.MeshBasicMaterial({
          color: c,
          transparent: true,
          opacity: 0.54,
          depthWrite: false,
          blending: THREE.AdditiveBlending,
        })
      );
      wake.position.z = -0.22;
      wake.scale.set(0.68, 0.68, 1.08);
      wake.renderOrder = 4;
      g.add(wake);
    } else if (kind === 'cannon') {
      // Aerodynamic armored warhead + glowing plasma collar + fierce jet exhaust cone
      const noseGeo = this.getCultSharedGeo('projCannonNoseGeo', () => {
        const cg = new THREE.ConeGeometry(0.064, 0.19, 8);
        cg.rotateX(Math.PI / 2);
        return cg;
      });
      const collarGeo = this.getCultSharedGeo('projCannonCollarGeo', () => new THREE.TorusGeometry(0.056, 0.014, 6, 12));
      const wakeGeo = this.getCultSharedGeo('projWakeConeGeo', () => {
        const cg = new THREE.ConeGeometry(0.048, 0.32, 6);
        cg.rotateX(-Math.PI / 2);
        return cg;
      });

      const spinner = new THREE.Group();
      g.add(spinner);
      spinGroup = spinner;
      rollSpin = 18;

      const shell = new THREE.Mesh(
        noseGeo,
        new THREE.MeshBasicMaterial({
          color: c,
          transparent: true,
          opacity: 0.96,
          depthWrite: false,
          blending: THREE.AdditiveBlending,
        })
      );
      shell.position.z = 0.12;
      shell.scale.set(1.12, 1.12, 1.08);
      shell.renderOrder = 5;
      spinner.add(shell);

      const core = new THREE.Mesh(
        noseGeo,
        new THREE.MeshBasicMaterial({ color: 0xfffce8, transparent: true, opacity: 0.98, depthWrite: false })
      );
      core.position.z = 0.13;
      core.scale.set(0.54, 0.54, 0.88);
      core.renderOrder = 6;
      spinner.add(core);

      const collar = new THREE.Mesh(
        collarGeo,
        new THREE.MeshBasicMaterial({
          color: 0xffea9f,
          transparent: true,
          opacity: 0.92,
          depthWrite: false,
          blending: THREE.AdditiveBlending,
        })
      );
      collar.position.z = 0.01;
      collar.renderOrder = 6;
      spinner.add(collar);

      const jetOuter = new THREE.Mesh(
        wakeGeo,
        new THREE.MeshBasicMaterial({
          color: c,
          transparent: true,
          opacity: 0.72,
          depthWrite: false,
          blending: THREE.AdditiveBlending,
        })
      );
      jetOuter.position.z = -0.18;
      jetOuter.scale.set(1.06, 1.06, 1.24);
      jetOuter.renderOrder = 4;
      g.add(jetOuter);

      const jetCore = new THREE.Mesh(
        wakeGeo,
        new THREE.MeshBasicMaterial({
          color: 0xfff4c2,
          transparent: true,
          opacity: 0.88,
          depthWrite: false,
          blending: THREE.AdditiveBlending,
        })
      );
      jetCore.position.z = -0.13;
      jetCore.scale.set(0.48, 0.48, 0.86);
      jetCore.renderOrder = 5;
      g.add(jetCore);
    } else if (kind === 'disc') {
      // Spinning razor star-chakram / energy shield disc
      const bladeGeo = this.getCultSharedGeo('projDiscBladeGeo', () => this.buildSharpBladeGeo(0.18, 0.062));
      const discCoreGeo = this.getCultSharedGeo('projDiscCoreGeo', () => new THREE.CylinderGeometry(0.088, 0.088, 0.024, 12));
      const rimRingGeo = this.getSharedRingGeo(0.68, 16);
      const leadArcGeo = this.getCultSharedGeo('projDiscLeadGeo', () =>
        buildCrescentSlashGeo(0.185, 0.045, Math.PI * 1.15, 12)
      );

      const spinner = new THREE.Group();
      g.add(spinner);
      spinGroup = spinner;
      yawSpin = 28;

      const boss = new THREE.Mesh(
        discCoreGeo,
        new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: 0.94, depthWrite: false })
      );
      boss.renderOrder = 5;
      spinner.add(boss);

      const rim = new THREE.Mesh(
        rimRingGeo,
        new THREE.MeshBasicMaterial({
          color: 0xfffbe8,
          transparent: true,
          opacity: 0.95,
          side: THREE.DoubleSide,
          depthWrite: false,
          blending: THREE.AdditiveBlending,
        })
      );
      rim.rotation.x = -Math.PI / 2;
      rim.scale.setScalar(0.155);
      rim.renderOrder = 6;
      spinner.add(rim);

      for (let bi = 0; bi < 4; bi++) {
        const blade = new THREE.Mesh(
          bladeGeo,
          new THREE.MeshBasicMaterial({
            color: bi % 2 === 0 ? c : 0xfff6cf,
            transparent: true,
            opacity: 0.94,
            side: THREE.DoubleSide,
            depthWrite: false,
            blending: THREE.AdditiveBlending,
          })
        );
        blade.rotation.y = (bi / 4) * Math.PI * 2;
        blade.renderOrder = 6;
        spinner.add(blade);
      }

      const leadArc = new THREE.Mesh(
        leadArcGeo,
        new THREE.MeshBasicMaterial({
          color: c,
          transparent: true,
          opacity: 0.85,
          side: THREE.DoubleSide,
          depthWrite: false,
          blending: THREE.AdditiveBlending,
        })
      );
      leadArc.rotation.y = Math.PI;
      leadArc.renderOrder = 5;
      g.add(leadArc);
    } else if (kind === 'talisman') {
      // Razor crescent spirit wave blade / glowing talisman card
      const crescentGeo = this.getCultSharedGeo('projTalismanWaveGeo', () =>
        buildCrescentSlashGeo(0.175, 0.068, 2.25, 12)
      );
      const cardGeo = this.getCultSharedGeo('projTalismanCardGeo', () => {
        const pg = new THREE.PlaneGeometry(0.1, 0.22);
        pg.rotateX(Math.PI / 2);
        return pg;
      });
      const wakeGeo = this.getCultSharedGeo('projWakeConeGeo', () => {
        const cg = new THREE.ConeGeometry(0.048, 0.32, 6);
        cg.rotateX(-Math.PI / 2);
        return cg;
      });

      const spinner = new THREE.Group();
      g.add(spinner);
      spinGroup = spinner;
      rollSpin = 12;

      const waveOuter = new THREE.Mesh(
        crescentGeo,
        new THREE.MeshBasicMaterial({
          color: c,
          transparent: true,
          opacity: 0.92,
          side: THREE.DoubleSide,
          depthWrite: false,
          blending: THREE.AdditiveBlending,
        })
      );
      waveOuter.position.z = 0.04;
      waveOuter.rotation.y = Math.PI;
      waveOuter.renderOrder = 5;
      spinner.add(waveOuter);

      const waveCore = new THREE.Mesh(
        crescentGeo,
        new THREE.MeshBasicMaterial({
          color: 0xfffce6,
          transparent: true,
          opacity: 0.96,
          side: THREE.DoubleSide,
          depthWrite: false,
          blending: THREE.AdditiveBlending,
        })
      );
      waveCore.position.z = 0.05;
      waveCore.rotation.y = Math.PI;
      waveCore.scale.set(0.86, 1, 0.65);
      waveCore.renderOrder = 6;
      spinner.add(waveCore);

      const card = new THREE.Mesh(
        cardGeo,
        new THREE.MeshBasicMaterial({
          color: 0xffefb0,
          transparent: true,
          opacity: 0.88,
          side: THREE.DoubleSide,
          depthWrite: false,
        })
      );
      card.renderOrder = 5;
      spinner.add(card);

      const wake = new THREE.Mesh(
        wakeGeo,
        new THREE.MeshBasicMaterial({
          color: c,
          transparent: true,
          opacity: 0.52,
          depthWrite: false,
          blending: THREE.AdditiveBlending,
        })
      );
      wake.position.z = -0.15;
      wake.scale.set(0.75, 0.45, 0.96);
      wake.renderOrder = 4;
      g.add(wake);
    } else if (kind === 'orb') {
      // Concentrated radiant elemental sphere + 2 tilted spinning rune rings + comet wake
      const coreGeo = this.getCultSharedGeo('projOrbCoreGeo', () => new THREE.IcosahedronGeometry(0.068, 1));
      const haloGeo = this.getSharedRingGeo(0.72, 14);
      const wakeGeo = this.getCultSharedGeo('projWakeConeGeo', () => {
        const cg = new THREE.ConeGeometry(0.048, 0.32, 6);
        cg.rotateX(-Math.PI / 2);
        return cg;
      });

      const aura = new THREE.Mesh(
        coreGeo,
        new THREE.MeshBasicMaterial({
          color: c,
          transparent: true,
          opacity: 0.84,
          depthWrite: false,
          blending: THREE.AdditiveBlending,
        })
      );
      aura.scale.setScalar(1.38);
      aura.renderOrder = 5;
      g.add(aura);

      const core = new THREE.Mesh(
        coreGeo,
        new THREE.MeshBasicMaterial({ color: 0xfffce8, transparent: true, opacity: 0.98, depthWrite: false })
      );
      core.scale.setScalar(0.84);
      core.renderOrder = 6;
      g.add(core);

      const spinner = new THREE.Group();
      g.add(spinner);
      spinGroup = spinner;
      yawSpin = 16;
      rollSpin = 12;

      for (let ri = 0; ri < 2; ri++) {
        const ring = new THREE.Mesh(
          haloGeo,
          new THREE.MeshBasicMaterial({
            color: ri === 0 ? c : 0xfff4c2,
            transparent: true,
            opacity: 0.9,
            side: THREE.DoubleSide,
            depthWrite: false,
            blending: THREE.AdditiveBlending,
          })
        );
        ring.scale.setScalar(0.145);
        ring.rotation.set(ri === 0 ? 0.65 : -0.65, ri * 0.9, 0);
        ring.renderOrder = 6;
        spinner.add(ring);
      }

      const wake = new THREE.Mesh(
        wakeGeo,
        new THREE.MeshBasicMaterial({
          color: c,
          transparent: true,
          opacity: 0.6,
          depthWrite: false,
          blending: THREE.AdditiveBlending,
        })
      );
      wake.position.z = -0.15;
      wake.scale.set(1.22, 1.22, 1.05);
      wake.renderOrder = 4;
      g.add(wake);
    } else if (kind === 'shadow') {
      // Jagged abyssal fang bolt + swept barbs + dark-violet/crimson rim core
      const fangGeo = this.getCultSharedGeo('projShadowFangGeo', () => {
        const cg = new THREE.ConeGeometry(0.068, 0.25, 5);
        cg.rotateX(Math.PI / 2);
        return cg;
      });
      const barbGeo = this.getCultSharedGeo('projShadowBarbGeo', () => this.buildSharpBladeGeo(0.28, 0.088));
      const wakeGeo = this.getCultSharedGeo('projWakeConeGeo', () => {
        const cg = new THREE.ConeGeometry(0.048, 0.32, 6);
        cg.rotateX(-Math.PI / 2);
        return cg;
      });

      const spinner = new THREE.Group();
      g.add(spinner);
      spinGroup = spinner;
      rollSpin = 16;

      const darkSheath = new THREE.Mesh(
        fangGeo,
        new THREE.MeshBasicMaterial({ color: 0x1a0b2e, transparent: true, opacity: 0.92, depthWrite: false })
      );
      darkSheath.position.z = 0.13;
      darkSheath.scale.set(1.16, 1.16, 1.08);
      darkSheath.renderOrder = 5;
      spinner.add(darkSheath);

      const neonEdge = new THREE.Mesh(
        fangGeo,
        new THREE.MeshBasicMaterial({
          color: c,
          transparent: true,
          opacity: 0.95,
          depthWrite: false,
          blending: THREE.AdditiveBlending,
        })
      );
      neonEdge.position.z = 0.16;
      neonEdge.scale.set(0.7, 0.7, 0.96);
      neonEdge.renderOrder = 6;
      spinner.add(neonEdge);

      for (let bi = 0; bi < 2; bi++) {
        const barb = new THREE.Mesh(
          barbGeo,
          new THREE.MeshBasicMaterial({
            color: c,
            transparent: true,
            opacity: 0.9,
            side: THREE.DoubleSide,
            depthWrite: false,
            blending: THREE.AdditiveBlending,
          })
        );
        barb.position.z = -0.02;
        barb.rotation.z = bi === 0 ? 0.42 : -0.42;
        barb.renderOrder = 5;
        spinner.add(barb);
      }

      const wake = new THREE.Mesh(
        wakeGeo,
        new THREE.MeshBasicMaterial({
          color: c,
          transparent: true,
          opacity: 0.58,
          depthWrite: false,
          blending: THREE.AdditiveBlending,
        })
      );
      wake.position.z = -0.17;
      wake.scale.set(0.95, 0.95, 1.15);
      wake.renderOrder = 4;
      g.add(wake);
    } else {
      // 'lance': Piercing energy spearhead + swept stabilizer fins + supersonic wake
      const lanceGeo = this.getCultSharedGeo('projLanceHeadGeo', () => {
        const cg = new THREE.ConeGeometry(0.062, 0.25, 6);
        cg.rotateX(Math.PI / 2);
        return cg;
      });
      const wingGeo = this.getCultSharedGeo('projLanceWingGeo', () => this.buildSharpBladeGeo(0.28, 0.1));
      const collarGeo = this.getSharedRingGeo(0.68, 14);
      const wakeGeo = this.getCultSharedGeo('projWakeConeGeo', () => {
        const cg = new THREE.ConeGeometry(0.048, 0.32, 6);
        cg.rotateX(-Math.PI / 2);
        return cg;
      });

      const spinner = new THREE.Group();
      g.add(spinner);
      spinGroup = spinner;
      rollSpin = 14;

      const outer = new THREE.Mesh(
        lanceGeo,
        new THREE.MeshBasicMaterial({
          color: c,
          transparent: true,
          opacity: 0.94,
          depthWrite: false,
          blending: THREE.AdditiveBlending,
        })
      );
      outer.position.z = 0.16;
      outer.scale.set(1.12, 1.12, 1.1);
      outer.renderOrder = 5;
      spinner.add(outer);

      const core = new THREE.Mesh(
        lanceGeo,
        new THREE.MeshBasicMaterial({ color: 0xfffce8, transparent: true, opacity: 0.98, depthWrite: false })
      );
      core.position.z = 0.17;
      core.scale.set(0.52, 0.52, 0.92);
      core.renderOrder = 6;
      spinner.add(core);

      for (let wi = 0; wi < 2; wi++) {
        const wing = new THREE.Mesh(
          wingGeo,
          new THREE.MeshBasicMaterial({
            color: wi === 0 ? c : 0xfff6cf,
            transparent: true,
            opacity: 0.88,
            side: THREE.DoubleSide,
            depthWrite: false,
            blending: THREE.AdditiveBlending,
          })
        );
        wing.position.z = -0.04;
        wing.rotation.z = wi === 0 ? 0.24 : -0.24 + Math.PI / 2;
        wing.renderOrder = 5;
        spinner.add(wing);
      }

      const collar = new THREE.Mesh(
        collarGeo,
        new THREE.MeshBasicMaterial({
          color: 0xfff6cf,
          transparent: true,
          opacity: 0.86,
          side: THREE.DoubleSide,
          depthWrite: false,
          blending: THREE.AdditiveBlending,
        })
      );
      collar.position.z = 0.04;
      collar.scale.setScalar(0.088);
      collar.renderOrder = 6;
      g.add(collar);

      const wake = new THREE.Mesh(
        wakeGeo,
        new THREE.MeshBasicMaterial({
          color: c,
          transparent: true,
          opacity: 0.64,
          depthWrite: false,
          blending: THREE.AdditiveBlending,
        })
      );
      wake.position.z = -0.18;
      wake.scale.set(0.88, 0.88, 1.32);
      wake.renderOrder = 4;
      g.add(wake);
    }

    // Crisp muzzle shock-collar on primary launch
    if (hitBurst && opts?.muzzle !== false) {
      this.softRing(x0, y0, z0, c, 0.045 * pw, 2.2, 0.085, 0.78, 0, yaw, 0.72);
    }

    this.fx.push({
      m: g,
      l: dur,
      t: dur,
      bolt: {
        x0,
        y0,
        z0,
        x1,
        y1,
        z1,
        c,
        hitBurst,
        arcH,
        yaw,
        baseScale: pw,
        spinGroup,
        rollSpin,
        yawSpin,
      },
    });
  }

  public beam(x: number, y0: number, z: number, c: number, r = 0.12, h = 2.6, l = 0.22): void {
    if (this.fx.length > this.maxFx + 5) return;
    const sleekR = Math.min(r * 0.44, 0.088);
    const sleekH = Math.min(h * 0.7, 2.15);
    const dur = Math.min(l * 0.66, 0.16);

    const g = new THREE.Group();
    g.position.set(x, y0 + sleekH * 0.5, z);
    g.scale.set(sleekR, sleekH, sleekR);
    this.scene.add(g);

    const taperHexGeo = this.getCultSharedGeo('beamTaperHexGeo', () => new THREE.CylinderGeometry(0.38, 0.72, 1, 6));
    const coreDiamondGeo = this.getCultSharedGeo('beamCoreDiamGeo', () => new THREE.CylinderGeometry(0.28, 0.46, 1, 4));

    const outer = new THREE.Mesh(
      taperHexGeo,
      new THREE.MeshBasicMaterial({
        color: c,
        transparent: true,
        opacity: 0.8,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      })
    );
    outer.renderOrder = 4;
    g.add(outer);

    const core = new THREE.Mesh(
      coreDiamondGeo,
      new THREE.MeshBasicMaterial({
        color: 0xfffbe8,
        transparent: true,
        opacity: 0.96,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      })
    );
    core.scale.set(0.5, 1, 0.5);
    core.renderOrder = 5;
    g.add(core);

    const baseRing = new THREE.Mesh(
      this.getSharedRingGeo(0.7, 16),
      new THREE.MeshBasicMaterial({
        color: c,
        transparent: true,
        opacity: 0.86,
        side: THREE.DoubleSide,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      })
    );
    baseRing.rotation.x = -Math.PI / 2;
    baseRing.position.y = -0.49;
    baseRing.scale.setScalar(2.6);
    baseRing.renderOrder = 5;
    g.add(baseRing);

    this.fx.push({ m: g, l: dur, t: dur, beam: { r: sleekR, h: sleekH, core, baseRing } });
  }

  public wave(x: number, z: number, c: number, r: number, y?: number): void {
    if (this.fx.length > this.maxFx + 5) return;
    const isWorldExpand = r >= 5;
    const targetR = isWorldExpand ? r : Math.min(r * 0.54, 1.02);
    const dur = isWorldExpand ? 0.38 : 0.135;
    const m = this.acquirePooledMesh(
      this.getSharedRingGeo(0.89, 22),
      this.acquireBasicMat(c, 0.86, { side: THREE.DoubleSide, polyOffset: true, pf: -2, pu: -2 })
    );
    m.rotation.x = -Math.PI / 2;
    m.position.set(x, y == null ? 0.05 : y, z);
    m.scale.setScalar(Math.max(0.06, targetR * 0.18));
    m.renderOrder = 3;
    this.scene.add(m);
    this.fx.push({ m, l: dur, t: dur, s: targetR });
  }

  public jumpWind(
    x: number,
    y: number,
    z: number,
    c = 0xeaf8ff,
    scale = 0.7,
    mode: 'takeoff' | 'glide' | 'land' = 'takeoff',
    mvx = 0,
    mvz = 0
  ): void {
    if (this.fx.length > Math.max(24, this.maxFx - 6)) return;
    if (mode === 'takeoff' || mode === 'land') {
      const isTakeoff = mode === 'takeoff';
      const ring = this.acquirePooledMesh(
        this.getSharedRingGeo(isTakeoff ? 0.8 : 0.84, 16),
        this.acquireBasicMat(c, isTakeoff ? 0.28 : 0.24, { side: THREE.DoubleSide, polyOffset: true, pf: -2, pu: -2 })
      );
      ring.rotation.x = -Math.PI / 2;
      ring.position.set(x, y + (isTakeoff ? 0.05 : 0.04), z);
      ring.scale.setScalar(0.21 * scale);
      ring.renderOrder = 3;
      this.scene.add(ring);
      const dur = isTakeoff ? 0.25 : 0.2;
      this.fx.push({
        m: ring,
        l: dur,
        t: dur,
        wind: {
          kind: 'ring',
          vx: 0,
          vy: isTakeoff ? 0.22 : 0.04,
          vz: 0,
          maxOp: isTakeoff ? 0.28 : 0.24,
          sx: 0.21 * scale,
          sy: 0.21 * scale,
          sz: 0.21 * scale,
          grow: isTakeoff ? 1.4 : 1.25,
          spin: isTakeoff ? 2.6 : 1.5,
        },
      });

      if (isTakeoff) {
        const wispCount = 2;
        for (let i = 0; i < wispCount; i++) {
          const ang = Math.random() * Math.PI * 2 + i * Math.PI;
          const rad = 0.11 * scale;
          const wisp = this.acquirePooledMesh(this.cylGeo, this.acquireBasicMat(c, 0.2));
          const wx = 0.013 * scale;
          const wy = 0.18 * scale;
          wisp.position.set(x + Math.cos(ang) * rad, y + 0.12 * scale, z + Math.sin(ang) * rad);
          wisp.rotation.set(rnd(-0.2, 0.2), ang, rnd(-0.2, 0.2));
          wisp.scale.set(wx, wy, wx);
          wisp.castShadow = false;
          wisp.receiveShadow = false;
          wisp.renderOrder = 4;
          this.scene.add(wisp);
          const wDur = rnd(0.18, 0.24);
          this.fx.push({
            m: wisp,
            l: wDur,
            t: wDur,
            wind: {
              kind: 'wisp',
              vx: Math.cos(ang) * 0.24 * scale,
              vy: rnd(0.85, 1.25) * scale,
              vz: Math.sin(ang) * 0.24 * scale,
              maxOp: 0.2,
              sx: wx,
              sy: wy,
              sz: wx,
              grow: 0.35,
              spin: 0,
            },
          });
        }
      }
      return;
    }

    const wisp = this.acquirePooledMesh(this.cylGeo, this.acquireBasicMat(c, 0.16));
    const spd = Math.hypot(mvx, mvz);
    const wx = 0.011 * scale;
    const wy = 0.21 * scale;
    const ox = rnd(-0.11, 0.11) * scale;
    const oz = rnd(-0.11, 0.11) * scale;
    wisp.position.set(x + ox, y + rnd(0.06, 0.22) * scale, z + oz);
    if (spd > 0.12) {
      wisp.rotation.order = 'YXZ';
      wisp.rotation.y = Math.atan2(mvx, mvz);
      wisp.rotation.x = Math.PI * 0.42;
    } else {
      wisp.rotation.set(rnd(-0.25, 0.25), rnd(0, Math.PI), rnd(-0.25, 0.25));
    }
    wisp.scale.set(wx, wy, wx);
    wisp.castShadow = false;
    wisp.receiveShadow = false;
    wisp.renderOrder = 4;
    this.scene.add(wisp);
    const gDur = rnd(0.16, 0.22);
    this.fx.push({
      m: wisp,
      l: gDur,
      t: gDur,
      wind: {
        kind: 'wisp',
        vx: -mvx * 0.24 + rnd(-0.06, 0.06),
        vy: -0.22 * scale,
        vz: -mvz * 0.24 + rnd(-0.06, 0.06),
        maxOp: 0.18,
        sx: wx,
        sy: wy,
        sz: wx,
        grow: 0.3,
        spin: 0,
      },
    });
  }

  public jumpSideWind(
    x: number,
    y: number,
    z: number,
    mvx: number,
    mvz: number,
    c = 0xe4f7ff,
    scale = 0.72,
    bank = 0
  ): void {
    const spd = Math.hypot(mvx, mvz);
    if (spd < 0.08 || this.fx.length > this.maxFx + 6) return;
    const fx = mvx / spd;
    const fz = mvz / spd;
    // Perpendicular right vector for left/right flank slipstream streaks
    const rx = -fz;
    const rz = fx;
    const yaw = Math.atan2(fx, fz);

    for (const side of [-1, 1]) {
      if (this.fx.length > this.maxFx + 10) break;
      const lat = side * rnd(0.24, 0.38) * scale;
      const back = rnd(-0.18, 0.06) * scale;
      const hOff = rnd(0.22, 0.52) * scale - side * bank * 0.16 * scale;
      const wx = 0.0085 * scale;
      const wy = rnd(0.42, 0.68) * scale;
      const maxOp = rnd(0.22, 0.32);
      const streak = this.acquirePooledMesh(this.cylGeo, this.acquireBasicMat(c, maxOp));
      streak.position.set(x + rx * lat + fx * back, y + hOff, z + rz * lat + fz * back);
      streak.rotation.order = 'YXZ';
      streak.rotation.y = yaw;
      streak.rotation.x = Math.PI * 0.48;
      streak.scale.set(wx, wy, wx);
      streak.castShadow = false;
      streak.receiveShadow = false;
      streak.renderOrder = 4;
      this.scene.add(streak);
      const dur = rnd(0.28, 0.4);
      this.fx.push({
        m: streak,
        l: dur,
        t: dur,
        wind: {
          kind: 'wisp',
          vx: -fx * rnd(1.05, 1.55) + rx * side * 0.14,
          vy: -rnd(0.16, 0.34) * scale,
          vz: -fz * rnd(1.05, 1.55) + rz * side * 0.14,
          maxOp,
          sx: wx,
          sy: wy,
          sz: wx,
          grow: 0.45,
          spin: 0,
        },
      });
    }
  }

  public flash(x: number, y: number, z: number, c: number, s: number, l: number, geo?: THREE.BufferGeometry): void {
    if (this.fx.length > this.maxFx + 8) return;
    const dur = Math.min(l * 0.65, 0.105);
    const sz = geo ? Math.min(s, 0.44) : Math.min(s * 0.42, 0.38);
    const m = this.acquirePooledMesh(geo || this.octGeo, this.acquireBasicMat(c, 0.92));
    m.position.set(x, y, z);
    m.scale.setScalar(sz * 0.45);
    m.castShadow = false;
    m.receiveShadow = false;
    m.renderOrder = 5;
    this.scene.add(m);
    this.fx.push({
      m,
      l: dur,
      t: dur,
      s: sz,
      flashPulse: { peakK: 0.22, baseScale: sz },
    });
  }

  public createDimensionalRiftGroup(_c = 0x7c3aed, scale = 1): THREE.Group {
    const g = new THREE.Group();
    g.scale.setScalar(scale);

    const mkPortalMat = (col: number, op: number) =>
      new THREE.MeshBasicMaterial({
        color: col,
        transparent: true,
        opacity: op,
        side: THREE.DoubleSide,
        depthWrite: false,
      });

    const makeTearGeo = (hw: number, hh: number) => {
      const s = new THREE.Shape();
      s.moveTo(0, hh);
      s.bezierCurveTo(hw * 0.52, hh * 0.5, hw, hh * 0.24, hw, 0);
      s.bezierCurveTo(hw, -hh * 0.24, hw * 0.52, -hh * 0.5, 0, -hh);
      s.bezierCurveTo(-hw * 0.52, -hh * 0.5, -hw, -hh * 0.24, -hw, 0);
      s.bezierCurveTo(-hw, hh * 0.24, -hw * 0.52, hh * 0.5, 0, hh);
      return new THREE.ShapeGeometry(s, 20);
    };

    const portalCore = new THREE.Group();
    g.add(portalCore);

    const outerAura = new THREE.Mesh(makeTearGeo(0.32, 0.78), mkPortalMat(0x5b21b6, 0.52));
    outerAura.position.z = -0.006;
    outerAura.renderOrder = 3;
    portalCore.add(outerAura);

    const rimGlow = new THREE.Mesh(makeTearGeo(0.255, 0.72), mkPortalMat(0xa855f7, 0.86));
    rimGlow.position.z = 0;
    rimGlow.renderOrder = 4;
    portalCore.add(rimGlow);

    const voidMesh = new THREE.Mesh(makeTearGeo(0.205, 0.65), mkPortalMat(0x04010a, 0.98));
    voidMesh.position.z = 0.005;
    voidMesh.renderOrder = 5;
    portalCore.add(voidMesh);

    const innerWisp = new THREE.Mesh(makeTearGeo(0.115, 0.52), mkPortalMat(0x4c1d95, 0.52));
    innerWisp.position.z = 0.009;
    innerWisp.renderOrder = 6;
    portalCore.add(innerWisp);

    const groundAura = new THREE.Mesh(
      new THREE.CircleGeometry(0.34, 20),
      new THREE.MeshBasicMaterial({
        color: 0x4c1d95,
        transparent: true,
        opacity: 0.36,
        side: THREE.DoubleSide,
        depthWrite: false,
        polygonOffset: true,
        polygonOffsetFactor: -2,
        polygonOffsetUnits: -2,
      })
    );
    groundAura.rotation.x = -Math.PI / 2;
    groundAura.position.y = -0.73;
    groundAura.renderOrder = 3;
    g.add(groundAura);

    g.userData = {
      portalCore,
      outerAura,
      rimGlow,
      voidMesh,
      innerWisp,
      groundAura,
      animTime: Math.random() * 6,
    };
    return g;
  }

  public animateDimensionalRiftGroup(
    g: THREE.Group,
    dt: number,
    openFrac: number,
    opacityMul = 1,
    stretchY = 1
  ): void {
    const u = g.userData;
    if (!u?.portalCore) return;
    u.animTime = (u.animTime || 0) + dt;
    const t = u.animTime;
    const op = Math.max(0.01, Math.min(1.22, openFrac));
    const vis = Math.max(0, Math.min(1, opacityMul));

    const breathX = 1 + 0.05 * Math.sin(t * 5.2);
    const breathY = 1 + 0.025 * Math.cos(t * 4.1);
    u.portalCore.scale.set(
      Math.max(0.02, op * breathX),
      Math.max(0.18, (0.42 + 0.58 * Math.min(1.06, op)) * breathY * stretchY),
      1
    );

    const wispPulse = 0.88 + 0.16 * Math.sin(t * 6.8);
    u.innerWisp.scale.set(wispPulse, 1, 1);

    (u.outerAura.material as THREE.MeshBasicMaterial).opacity = (0.46 + 0.1 * Math.sin(t * 4.5)) * vis;
    (u.rimGlow.material as THREE.MeshBasicMaterial).opacity = (0.82 + 0.14 * Math.sin(t * 6.2)) * vis;
    (u.voidMesh.material as THREE.MeshBasicMaterial).opacity = 0.98 * vis;
    (u.innerWisp.material as THREE.MeshBasicMaterial).opacity = (0.44 + 0.16 * Math.sin(t * 7.4)) * vis;

    if (u.groundAura) {
      const grScale = 0.36 + 0.68 * Math.min(1.1, op);
      u.groundAura.scale.set(grScale, grScale * 0.68, 1);
      (u.groundAura.material as THREE.MeshBasicMaterial).opacity = 0.36 * vis * Math.min(1, op * 1.35);
    }
  }

  public disposeObjectTree(root: THREE.Object3D): void {
    root.traverse((ch) => {
      const mesh = ch as THREE.Mesh;
      if (mesh.isMesh) {
        if (mesh.geometry && !this.sharedGeos.has(mesh.geometry) && !mesh.geometry.userData?.sharedGeo) {
          mesh.geometry.dispose();
        }
        const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
        mats.forEach((mat) => mat?.dispose?.());
      }
    });
  }

  public dimensionalRift(
    x: number,
    y: number,
    z: number,
    yaw: number,
    c = 0x7c3aed,
    life = 2.6,
    scale = 1,
    initialOpen = 0.08
  ): THREE.Group {
    const g = this.createDimensionalRiftGroup(c, scale);
    g.position.set(x, y, z);
    g.rotation.y = yaw;
    this.animateDimensionalRiftGroup(g, 0, initialOpen, 1);
    this.scene.add(g);
    this.fx.push({
      m: g,
      l: life,
      t: life,
      rift: {
        initialOpen,
        closeWindow: Math.min(0.22, life * 0.34),
        baseScale: scale,
        color: c,
      },
    });
    if (initialOpen < 0.5) {
      this.softRing(x, y - 0.68, z, 0xa855f7, 0.14 * scale, 1.6, 0.18, 0.48, -Math.PI / 2, 0, 0.85);
      this.burst(x, y, z, 0xc084fc, 4, 0.95, 0.036);
    }
    return g;
  }

  public qiWisp(
    x: number,
    y: number,
    z: number,
    c = 0xffe48a,
    scale = 1,
    vy = 0.42
  ): void {
    const psCap = Math.max(12, this.maxParticles - 10);
    if (this.ps.length >= psCap) return;
    const sz = rnd(0.015, 0.028) * scale;
    const ang = rnd(0, Math.PI * 2);
    const radialSpd = rnd(0.04, 0.14) * scale;
    this.spawnParticle(
      this.octGeo,
      x,
      y,
      z,
      Math.random() < 0.35 ? 0xfff8dc : c,
      c,
      sz * 0.55,
      sz * 1.9,
      sz * 0.55,
      Math.cos(ang) * radialSpd,
      vy * rnd(0.75, 1.25),
      Math.sin(ang) * radialSpd,
      rnd(0.62, 1.08),
      { opacity: 0.84, grav: -0.95, drag: 2.1, spin: 5.5, floor: y - 0.5 }
    );
  }

  public createDaoFormationGroup(
    mode: 'dao' | 'ascend' | 'master' = 'dao',
    primaryColor = 0xffd23a,
    accentColor = 0x8ef2dc
  ): THREE.Group {
    const g = new THREE.Group();
    const texBagua = this.getCultivationTexture('bagua');
    const texLotus = this.getCultivationTexture('lotus');
    const texPetal = this.getCultivationTexture('petal');
    const texVeil = this.getCultivationTexture('veil');

    const sealGeo = this.getCultSharedGeo('sealPlane', () => new THREE.PlaneGeometry(1.42, 1.42));
    const lotusGeo = this.getCultSharedGeo('lotusPlane', () => new THREE.PlaneGeometry(0.96, 0.96));
    const haloGeo = this.getCultSharedGeo('crownHaloPlane', () => new THREE.PlaneGeometry(0.94, 0.94));
    const petalGeo = this.getCultSharedGeo('petalBladePlane', () => new THREE.PlaneGeometry(0.24, 0.44));
    const bladeGeo = this.getCultSharedGeo('talismanBladePlane', () => new THREE.PlaneGeometry(0.11, 0.46));
    const veilGeo = this.getCultSharedGeo('cultVeilCyl', () => new THREE.CylinderGeometry(0.36, 0.24, 1.24, 18, 1, true));

    const groundMat = new THREE.MeshBasicMaterial({
      map: texBagua,
      color: primaryColor,
      transparent: true,
      opacity: 0.72,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
    });
    const groundSeal = new THREE.Mesh(sealGeo, groundMat);
    groundSeal.rotation.x = -Math.PI / 2;
    groundSeal.position.y = 0.024;
    groundSeal.renderOrder = 3;
    g.add(groundSeal);

    const lotusPivot = new THREE.Group();
    lotusPivot.position.y = 0.05;
    g.add(lotusPivot);

    const lotusDiscMat = new THREE.MeshBasicMaterial({
      map: texLotus,
      color: accentColor,
      transparent: true,
      opacity: 0.74,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
    });
    const lotusDisc = new THREE.Mesh(lotusGeo, lotusDiscMat);
    lotusDisc.rotation.x = -Math.PI / 2;
    lotusDisc.renderOrder = 4;
    lotusPivot.add(lotusDisc);

    // 8 blooming radiant lotus petals angled smoothly around the cultivator
    const petalMat = new THREE.MeshBasicMaterial({
      map: texPetal,
      color: mode === 'master' ? accentColor : primaryColor,
      transparent: true,
      opacity: 0.56,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
    });
    const lotusPetals: THREE.Mesh[] = [];
    for (let i = 0; i < 8; i++) {
      const ang = (i / 8) * Math.PI * 2;
      const pm = new THREE.Mesh(petalGeo, petalMat);
      pm.rotation.order = 'YXZ';
      pm.position.set(Math.cos(ang) * 0.34, 0.06, Math.sin(ang) * 0.34);
      pm.rotation.y = -ang + Math.PI * 0.5;
      pm.rotation.x = 0.92;
      pm.renderOrder = 4;
      lotusPivot.add(pm);
      lotusPetals.push(pm);
    }

    const veilMat = new THREE.MeshBasicMaterial({
      map: texVeil,
      color: primaryColor,
      transparent: true,
      opacity: mode === 'master' ? 0.1 : 0.16,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
    });
    const veil = new THREE.Mesh(veilGeo, veilMat);
    veil.position.y = 0.62;
    veil.renderOrder = 4;
    g.add(veil);

    const crownMat = new THREE.MeshBasicMaterial({
      map: texLotus,
      color: primaryColor,
      transparent: true,
      opacity: 0.62,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
    });
    const crownHalo = new THREE.Mesh(haloGeo, crownMat);
    crownHalo.rotation.order = 'YXZ';
    crownHalo.renderOrder = 5;
    g.add(crownHalo);

    const bladeCount = mode === 'master' ? 4 : 6;
    const bladeMat = new THREE.MeshBasicMaterial({
      map: texPetal,
      color: mode === 'master' ? primaryColor : 0xffe99a,
      transparent: true,
      opacity: 0.68,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
    });
    const orbMat = new THREE.MeshBasicMaterial({
      color: mode === 'master' ? accentColor : 0xfff5c4,
      transparent: true,
      opacity: 0.85,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    const blades: THREE.Mesh[] = [];
    const orbs: THREE.Mesh[] = [];
    for (let i = 0; i < bladeCount; i++) {
      const bm = new THREE.Mesh(bladeGeo, bladeMat);
      bm.rotation.order = 'YXZ';
      bm.renderOrder = 5;
      g.add(bm);
      blades.push(bm);

      const om = new THREE.Mesh(this.octGeo, orbMat);
      om.scale.set(0.022, 0.044, 0.022);
      om.renderOrder = 5;
      g.add(om);
      orbs.push(om);
    }

    g.userData = {
      mode,
      groundSeal,
      groundMat,
      lotusPivot,
      lotusDisc,
      lotusDiscMat,
      lotusPetals,
      petalMat,
      veil,
      veilMat,
      crownHalo,
      crownMat,
      blades,
      bladeMat,
      orbs,
      orbMat,
      spinTime: 0,
    };
    return g;
  }

  public updateDaoFormationGroup(
    g: THREE.Group,
    elapsed: number,
    totalDur: number,
    floatY: number,
    yaw: number,
    dt: number,
    scale = 1
  ): void {
    const ud = g.userData as {
      mode: 'dao' | 'ascend' | 'master';
      groundSeal: THREE.Mesh;
      groundMat: THREE.MeshBasicMaterial;
      lotusPivot: THREE.Group;
      lotusDisc: THREE.Mesh;
      lotusDiscMat: THREE.MeshBasicMaterial;
      lotusPetals: THREE.Mesh[];
      petalMat: THREE.MeshBasicMaterial;
      veil: THREE.Mesh;
      veilMat: THREE.MeshBasicMaterial;
      crownHalo: THREE.Mesh;
      crownMat: THREE.MeshBasicMaterial;
      blades: THREE.Mesh[];
      bladeMat: THREE.MeshBasicMaterial;
      orbs: THREE.Mesh[];
      orbMat: THREE.MeshBasicMaterial;
      spinTime: number;
    };
    if (!ud?.groundSeal) return;

    ud.spinTime = (ud.spinTime || 0) + dt;
    const t = ud.spinTime;
    const cl = (v: number) => Math.max(0, Math.min(1, v));
    const sm = (v: number) => {
      const c = cl(v);
      return c * c * (3 - 2 * c);
    };

    const fadeIn = sm(elapsed / 1.15);
    const fadeOut =
      ud.mode === 'dao'
        ? 1 - sm((elapsed - (totalDur - 0.55)) / 0.55)
        : 1;
    const climax =
      ud.mode === 'dao'
        ? sm((elapsed - Math.max(1.5, totalDur - 2.6)) / 2.2)
        : ud.mode === 'ascend'
        ? sm(elapsed / Math.max(1, totalDur))
        : 0;
    const env = fadeIn * fadeOut;
    const pulse = 0.5 + 0.5 * Math.sin(t * 2.4);

    // 1. Ground Bagua seal slowly turns and breathes
    ud.groundMat.opacity = (0.48 + pulse * 0.16 + climax * 0.24) * env;
    const groundSc = (0.76 + 0.24 * fadeIn + pulse * 0.04 + climax * 0.14) * scale;
    ud.groundSeal.scale.setScalar(groundSc);
    ud.groundSeal.rotation.z = t * (0.45 + climax * 0.85);

    // 2. Blooming 8-petal floating lotus dais tracks the levitating cultivator
    const lotusY = 0.045 + floatY * 0.96;
    ud.lotusPivot.position.y = lotusY;
    ud.lotusPivot.rotation.y = -t * (0.55 + climax * 0.75);
    const lotusSc = (0.72 + 0.28 * fadeIn + pulse * 0.05) * scale;
    ud.lotusPivot.scale.setScalar(lotusSc);
    ud.lotusDiscMat.opacity = (0.52 + pulse * 0.16 + climax * 0.2) * env;
    ud.petalMat.opacity = (0.38 + pulse * 0.16 + climax * 0.22) * env;
    const petalTilt = 1.05 - fadeIn * 0.22 + Math.sin(t * 1.9) * 0.08 - climax * 0.16;
    for (let i = 0; i < ud.lotusPetals.length; i++) {
      ud.lotusPetals[i].rotation.x = petalTilt;
    }

    // 3. Soft vertical spirit qi veil
    ud.veilMat.opacity = ((ud.mode === 'master' ? 0.08 : 0.14) + pulse * 0.04 + climax * 0.12) * env;
    const veilScale = (0.88 + pulse * 0.06 + climax * 0.18) * scale;
    ud.veil.scale.set(veilScale, (0.8 + 0.2 * fadeIn + floatY * 0.45) * scale, veilScale);
    ud.veil.position.y = 0.56 * scale + floatY * 0.6;
    ud.veil.rotation.y = t * 0.35;

    // 4. Upright mandala halo behind cultivator's shoulders
    const haloBack = 0.19 * scale;
    ud.crownMat.opacity = (0.42 + pulse * 0.14 + climax * 0.24) * env;
    ud.crownHalo.position.set(
      -Math.sin(yaw) * haloBack,
      0.66 * scale + floatY,
      -Math.cos(yaw) * haloBack
    );
    ud.crownHalo.rotation.set(-0.14, yaw, t * (0.68 + climax * 0.9));
    ud.crownHalo.scale.setScalar((0.68 + 0.28 * fadeIn + pulse * 0.05 + climax * 0.16) * scale);

    // 5. Orbiting spirit calligraphy blades & crystal motes
    const n = ud.blades.length;
    const orbitRadius = (0.64 - climax * 0.16 + Math.sin(t * 1.6) * 0.03) * scale;
    const orbitSpeed = 0.95 + climax * 1.4;
    ud.bladeMat.opacity = (0.48 + pulse * 0.18 + climax * 0.24) * env;
    ud.orbMat.opacity = (0.66 + pulse * 0.22 + climax * 0.12) * env;
    for (let i = 0; i < n; i++) {
      const ang = (i / n) * Math.PI * 2 + t * orbitSpeed;
      const waveY = Math.sin(t * 2.2 + i * 1.05) * 0.085 * scale;
      const by = 0.48 * scale + floatY * 0.9 + waveY;
      const bx = Math.cos(ang) * orbitRadius;
      const bz = Math.sin(ang) * orbitRadius;
      const bm = ud.blades[i];
      bm.position.set(bx, by, bz);
      bm.rotation.set(0.24 + Math.sin(t * 1.7 + i) * 0.08, -ang + Math.PI * 0.5, 0.18);
      bm.scale.setScalar((0.74 + 0.26 * fadeIn + climax * 0.22) * scale);

      const orbAng = -ang * 1.25 + Math.PI / n;
      const orbR = orbitRadius * 0.78;
      const om = ud.orbs[i];
      om.position.set(
        Math.cos(orbAng) * orbR,
        0.34 * scale + floatY + Math.cos(t * 2.6 + i * 1.3) * 0.09 * scale,
        Math.sin(orbAng) * orbR
      );
      om.rotation.y = t * 2.4 + i;
    }
  }

  public cultivationBreakthrough(
    x: number,
    y: number,
    z: number,
    c = 0xffd23a,
    tierLevel = 1,
    isGrand = false
  ): void {
    if (this.fx.length >= this.maxFx + 12) return;
    const sc = (isGrand ? 1.28 : 0.92 + Math.min(3, tierLevel) * 0.08);
    const root = new THREE.Group();
    root.position.set(x, y, z);
    this.scene.add(root);

    const texBagua = this.getCultivationTexture('bagua');
    const texLotus = this.getCultivationTexture('lotus');
    const texPetal = this.getCultivationTexture('petal');
    const texVeil = this.getCultivationTexture('veil');

    const sealMat = new THREE.MeshBasicMaterial({
      map: texBagua,
      color: c,
      transparent: true,
      opacity: 0.92,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
    });
    const groundSeal = new THREE.Mesh(
      this.getCultSharedGeo('burstSealPlane', () => new THREE.PlaneGeometry(2.1, 2.1)),
      sealMat
    );
    groundSeal.rotation.x = -Math.PI / 2;
    groundSeal.position.y = 0.04;
    groundSeal.renderOrder = 5;
    root.add(groundSeal);

    const haloMat = new THREE.MeshBasicMaterial({
      map: texLotus,
      color: 0xfff3c4,
      transparent: true,
      opacity: 0.9,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
    });
    const riseHalo = new THREE.Mesh(
      this.getCultSharedGeo('burstLotusPlane', () => new THREE.PlaneGeometry(1.45, 1.45)),
      haloMat
    );
    riseHalo.rotation.x = -Math.PI / 2;
    riseHalo.position.y = 0.14;
    riseHalo.renderOrder = 6;
    root.add(riseHalo);

    const pillarMat = new THREE.MeshBasicMaterial({
      map: texVeil,
      color: c,
      transparent: true,
      opacity: isGrand ? 0.62 : 0.48,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
    });
    const pillar = new THREE.Mesh(
      this.getCultSharedGeo('burstOuterPillar', () => new THREE.CylinderGeometry(0.32, 0.56, 3.8, 16, 1, true)),
      pillarMat
    );
    pillar.position.y = 1.9;
    pillar.renderOrder = 5;
    root.add(pillar);

    const innerMat = new THREE.MeshBasicMaterial({
      map: texVeil,
      color: 0xfff8dc,
      transparent: true,
      opacity: 0.72,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
    });
    const innerPillar = new THREE.Mesh(
      this.getCultSharedGeo('burstInnerPillar', () => new THREE.CylinderGeometry(0.11, 0.22, 4.4, 12, 1, true)),
      innerMat
    );
    innerPillar.position.y = 2.2;
    innerPillar.renderOrder = 6;
    root.add(innerPillar);

    const petalCount = isGrand ? 10 : 6;
    const petalGeo = this.getCultSharedGeo('petalBladePlane', () => new THREE.PlaneGeometry(0.24, 0.44));
    const petals: { mesh: THREE.Mesh; dx: number; dz: number; speed: number; baseY: number }[] = [];
    for (let i = 0; i < petalCount; i++) {
      const ang = (i / petalCount) * Math.PI * 2;
      const pMat = new THREE.MeshBasicMaterial({
        map: texPetal,
        color: i % 2 === 0 ? c : 0xfff5c8,
        transparent: true,
        opacity: 0.9,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        side: THREE.DoubleSide,
      });
      const pm = new THREE.Mesh(petalGeo, pMat);
      const rad = 0.22 * sc;
      const py = 0.35 + (i % 3) * 0.16;
      pm.position.set(Math.cos(ang) * rad, py, Math.sin(ang) * rad);
      pm.rotation.order = 'YXZ';
      pm.rotation.set(0.45, -ang + Math.PI * 0.5, 0.25);
      pm.renderOrder = 7;
      root.add(pm);
      petals.push({
        mesh: pm,
        dx: Math.cos(ang),
        dz: Math.sin(ang),
        speed: (isGrand ? 1.55 : 1.15) * sc,
        baseY: py,
      });
    }

    const life = isGrand ? 1.35 : 0.95;
    this.fx.push({
      m: root,
      l: life,
      t: life,
      disposeGroup: true,
      cultBurst: {
        isGrand,
        baseScale: sc,
        spin: isGrand ? 2.1 : 1.65,
        groundSeal,
        riseHalo,
        pillar,
        innerPillar,
        petals,
      },
    });

    this.flash(x, y + 0.9, z, 0xfff5cc, (isGrand ? 0.95 : 0.65) * sc, 0.26);
    const wispN = isGrand ? 10 : 6;
    for (let i = 0; i < wispN; i++) {
      const ang = (i / wispN) * Math.PI * 2;
      const r = rnd(0.18, 0.52) * sc;
      this.qiWisp(x + Math.cos(ang) * r, y + rnd(0.16, 0.68), z + Math.sin(ang) * r, i % 2 === 0 ? c : 0xfff3b0, sc, rnd(0.75, 1.35));
    }
  }

  public sparkRing(g: THREE.Group, y: number, r: number, c: number): THREE.Mesh {
    const m = mkMesh(
      gTorus(r, 0.035, 4, 10),
      c,
      0,
      y,
      0,
      g,
      c,
      { roughness: 0.25, metalness: 0.4 }
    );
    m.rotation.x = Math.PI / 2;
    m.castShadow = false;
    return m;
  }

  public mkStele(x: number, z: number, a: number): THREE.Group {
    const AC = 0xffd23a;
    const g = new THREE.Group();
    g.position.set(x, 0, z);
    g.rotation.y = a;
    this.scene.add(g);

    // Carved 2-tier hexagonal immortal stone plinth
    mkMesh(gCyl(0.56, 0.62, 0.08, 6), 0x7b7872, 0, 0.04, 0, g);
    mkMesh(gCyl(0.42, 0.48, 0.09, 6), 0x8e8b85, 0, 0.125, 0, g);
    // Tapered stele monolith & gable crown
    mkMesh(gBox(0.54, 1.24, 0.16), 0x9b978e, 0, 0.78, 0, g);
    mkMesh(gBox(0.62, 0.09, 0.24), 0x747068, 0, 1.42, 0, g);
    mkMesh(gCyl(0.08, 0.22, 0.16, 4), 0xc9b47a, 0, 1.54, 0, g, 0x5c4714);

    // Golden engraved rune plaque
    const plaque = mkMesh(gBox(0.3, 0.68, 0.035), AC, 0, 0.82, 0.092, g, 0xffaa00);
    plaque.castShadow = false;

    // Ground lotus seal + shimmering spirit veil
    const sealMat = new THREE.MeshBasicMaterial({
      map: this.getCultivationTexture('lotus'),
      color: AC,
      transparent: true,
      opacity: 0.54,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
    });
    const seal = new THREE.Mesh(
      this.getCultSharedGeo('steleSealPlane', () => new THREE.PlaneGeometry(1.42, 1.42)),
      sealMat
    );
    seal.rotation.x = -Math.PI / 2;
    seal.position.y = 0.03;
    seal.renderOrder = 3;
    g.add(seal);

    const beamMat = new THREE.MeshBasicMaterial({
      map: this.getCultivationTexture('veil'),
      color: AC,
      transparent: true,
      opacity: 0.26,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
    });
    const beam = new THREE.Mesh(
      this.getCultSharedGeo('steleBeamCyl', () => new THREE.CylinderGeometry(0.18, 0.3, 3.6, 14, 1, true)),
      beamMat
    );
    beam.position.y = 1.82;
    beam.renderOrder = 4;
    g.add(beam);

    g.userData = { plaque, seal, sealMat, beam, beamMat };
    return g;
  }

  public altar(x: number, z: number, c: number): void {
    const g = new THREE.Group();
    g.position.set(x, 0, z);
    this.scene.add(g);
    mkMesh(gCyl(0.52, 0.56, 0.1, 6), 0x8c8a86, 0, 0.05, 0, g);
    for (let k = 0; k < 4; k++) {
      const a = k * Math.PI / 2 + 0.8;
      mkMesh(gBox(0.1, 0.44, 0.1), 0x9a968e, Math.cos(a) * 0.55, 0.22, Math.sin(a) * 0.55, g);
    }
    const bm = mkMesh(
      gCyl(0.18, 0.18, 2.6, 6),
      c,
      0,
      1.3,
      0,
      g,
      c,
      { transparent: true, opacity: 0.36, depthWrite: false, unique: true }
    );
    bm.castShadow = false;
    this.wave(x, z, c, 1.15);
    this.burst(x, 0.4, z, c, 10, 1.5, 0.07);
    this.fx.push({
      m: g,
      mt: bm,
      l: 1.5,
      t: 1.5,
      disposeGroup: true,
    });
  }

  public scaffold(x: number, z: number): THREE.Group {
    const g = grp(this.scene, x, 0, z);
    for (const a of [-0.5, 0.5]) {
      for (const c of [-0.5, 0.5]) {
        mkMesh(gBox(0.06, 1.02, 0.06), 0xb07a3c, a, 0.51, c, g);
      }
      for (const y of [0.46, 0.96]) {
        mkMesh(gBox(1.06, 0.05, 0.08), 0xd9a85c, 0, y, a, g);
        mkMesh(gBox(0.08, 0.05, 1.06), 0xd9a85c, a, y, 0, g);
      }
    }
    const p = mkMesh(gBox(0.78, 1, 0.78), 0xcbb48a, 0, 0.01, 0, g);
    p.scale.y = 0.01;
    g.userData.p = p;
    return g;
  }

  private buildDiamondPlateGeo(w = 0.24, h = 0.44): THREE.BufferGeometry {
    const hw = w * 0.5;
    const top = h * 0.58;
    const bot = -h * 0.42;
    const positions = new Float32Array([
      0, top, 0,
      hw, 0, 0,
      0, bot, 0,
      -hw, 0, 0,
    ]);
    const indices = [0, 1, 2, 0, 2, 3];
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geo.setIndex(indices);
    geo.computeVertexNormals();
    return geo;
  }

  private buildSharpBladeGeo(len = 0.9, w = 0.14): THREE.BufferGeometry {
    const hw = w * 0.5;
    const positions = new Float32Array([
      0, 0, len,
      hw, 0, len * 0.18,
      0, 0, -len * 0.22,
      -hw, 0, len * 0.18,
    ]);
    const indices = [0, 1, 2, 0, 2, 3];
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geo.setIndex(indices);
    geo.computeVertexNormals();
    return geo;
  }

  public cancelGuardBarrier(ownerKey: string): void {
    if (!ownerKey) return;
    for (let i = this.fx.length - 1; i >= 0; i--) {
      const f = this.fx[i];
      if (f.martialFx?.kind === 'barrier' && f.martialFx.ownerKey === ownerKey) {
        this.scene.remove(f.m);
        this.disposeObjectTree(f.m);
        this.fx.splice(i, 1);
      }
    }
  }

  public cancelAllGuardBarriers(): void {
    for (let i = this.fx.length - 1; i >= 0; i--) {
      const f = this.fx[i];
      if (f.martialFx?.kind === 'barrier') {
        this.scene.remove(f.m);
        this.disposeObjectTree(f.m);
        this.fx.splice(i, 1);
      }
    }
  }

  public cancelAllMartialFx(): void {
    for (let i = this.fx.length - 1; i >= 0; i--) {
      const f = this.fx[i];
      if (f.martialFx) {
        this.scene.remove(f.m);
        this.disposeObjectTree(f.m);
        this.fx.splice(i, 1);
      }
    }
  }

  public cancelAllEternalFx(): void {
    for (let i = this.fx.length - 1; i >= 0; i--) {
      const f = this.fx[i];
      if (f.eternalFx) {
        this.scene.remove(f.m);
        this.disposeObjectTree(f.m);
        this.fx.splice(i, 1);
      }
    }
  }

  public syncGuardBarrier(ownerKey: string, x: number, y: number, z: number): void {
    if (!ownerKey) return;
    for (let i = 0; i < this.fx.length; i++) {
      const f = this.fx[i];
      if (f.martialFx?.kind === 'barrier' && f.martialFx.ownerKey === ownerKey) {
        f.m.position.set(x, y, z);
      }
    }
  }

  public guardBarrier(
    x: number,
    y: number,
    z: number,
    c: number,
    yaw = 0,
    dur = 1.0,
    ownerKey?: string
  ): void {
    if (ownerKey) this.cancelGuardBarrier(ownerKey);
    if (this.fx.length >= this.maxFx + 15) return;

    const life = Math.max(0.25, Math.min(2.2, dur));
    const root = new THREE.Group();
    root.position.set(x, y, z);
    root.rotation.y = yaw;
    this.scene.add(root);

    // Orbiting sharp diamond kite-shield plates (strictly non-circular)
    const platesGrp = new THREE.Group();
    platesGrp.position.y = 0.46;
    root.add(platesGrp);
    const outerMat = new THREE.MeshBasicMaterial({
      color: c,
      transparent: true,
      opacity: 0.72,
      side: THREE.DoubleSide,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    const innerMat = new THREE.MeshBasicMaterial({
      color: 0xfff8dc,
      transparent: true,
      opacity: 0.9,
      side: THREE.DoubleSide,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    for (let i = 0; i < 4; i++) {
      const ang = (i / 4) * Math.PI * 2 + Math.PI / 4;
      const rad = 0.44;
      const pWrap = new THREE.Group();
      pWrap.position.set(Math.sin(ang) * rad, 0, Math.cos(ang) * rad);
      pWrap.rotation.y = ang;
      pWrap.rotation.x = -0.14;
      const om = new THREE.Mesh(this.buildDiamondPlateGeo(0.28, 0.52), outerMat.clone());
      const im = new THREE.Mesh(this.buildDiamondPlateGeo(0.14, 0.3), innerMat.clone());
      im.position.z = 0.015;
      om.renderOrder = 6;
      im.renderOrder = 7;
      pWrap.add(om, im);
      platesGrp.add(pWrap);
    }
    outerMat.dispose();
    innerMat.dispose();

    // Vertical diamond edge seal pillars (4-sided sharp prisms)
    const pillarsGrp = new THREE.Group();
    root.add(pillarsGrp);
    for (let i = 0; i < 4; i++) {
      const ang = (i / 4) * Math.PI * 2;
      const rad = 0.48;
      const pGeo = new THREE.CylinderGeometry(0.014, 0.032, 0.88, 4);
      const pMat = new THREE.MeshBasicMaterial({
        color: i % 2 === 0 ? c : 0xfff3c4,
        transparent: true,
        opacity: 0.62,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      });
      const pm = new THREE.Mesh(pGeo, pMat);
      pm.position.set(Math.sin(ang) * rad, 0.44, Math.cos(ang) * rad);
      pm.rotation.y = ang + Math.PI / 4;
      pm.renderOrder = 5;
      pillarsGrp.add(pm);
    }

    // Ground X-cross diamond sigil (sharp 4-point star, zero circle)
    const sigilGrp = new THREE.Group();
    sigilGrp.position.y = 0.04;
    root.add(sigilGrp);
    for (let i = 0; i < 4; i++) {
      const ang = (i / 4) * Math.PI * 2 + Math.PI / 4;
      const bGeo = this.buildSharpBladeGeo(0.76, 0.14);
      const bMat = new THREE.MeshBasicMaterial({
        color: i % 2 === 0 ? c : 0xfff6d2,
        transparent: true,
        opacity: 0.78,
        side: THREE.DoubleSide,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      });
      const bm = new THREE.Mesh(bGeo, bMat);
      bm.rotation.y = ang;
      bm.renderOrder = 5;
      sigilGrp.add(bm);
    }

    this.fx.push({
      m: root,
      l: life,
      t: life,
      disposeGroup: true,
      martialFx: {
        kind: 'barrier',
        ownerKey,
        spin: 1.65,
        baseScale: 1,
        maxOp: 1,
        grow: 0.12,
        plates: platesGrp,
        pillars: pillarsGrp,
        sigil: sigilGrp,
      },
    });
  }

  public guardPulseShard(x: number, y: number, z: number, c: number, yaw = 0): void {
    // Rising crisp diamond crystal sparks — zero circle/ring
    const psCap = Math.max(12, this.maxParticles - 5);
    for (let i = 0; i < 3 && this.ps.length < psCap; i++) {
      const ang = yaw + (i / 3) * Math.PI * 2 + rnd(-0.3, 0.3);
      const rad = rnd(0.28, 0.44);
      const s = rnd(0.02, 0.032);
      this.spawnParticle(
        this.octGeo,
        x + Math.sin(ang) * rad,
        y + rnd(0.08, 0.25),
        z + Math.cos(ang) * rad,
        i === 0 ? 0xfff8dc : c,
        c,
        s * 0.65,
        s * 2.1,
        s * 0.65,
        Math.sin(ang) * 0.25,
        rnd(1.1, 1.85),
        Math.cos(ang) * 0.25,
        rnd(0.26, 0.38),
        { opacity: 0.88, grav: 0.8, drag: 3.5, spin: 9, floor: y + 0.02 }
      );
    }
    this.chargeStarPulse(x, y + 0.05, z, c, 0.55, 0.22);
  }

  public guardDeflectCross(x: number, y: number, z: number, c: number, yaw = 0, ownerKey?: string): void {
    if (ownerKey) this.cancelGuardBarrier(ownerKey);
    if (this.fx.length >= this.maxFx + 15) return;

    const root = new THREE.Group();
    root.position.set(x, y + 0.46, z);
    root.rotation.y = yaw;
    this.scene.add(root);

    // Big X-shaped crossed diamond slash blades facing the incoming strike
    const platesGrp = new THREE.Group();
    root.add(platesGrp);
    for (let i = 0; i < 2; i++) {
      const ang = i === 0 ? Math.PI / 4 : -Math.PI / 4;
      const g1 = this.buildDiamondPlateGeo(0.22, 1.18);
      const m1 = new THREE.MeshBasicMaterial({
        color: i === 0 ? c : 0xfff8dc,
        transparent: true,
        opacity: 0.94,
        side: THREE.DoubleSide,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      });
      const mesh = new THREE.Mesh(g1, m1);
      mesh.rotation.z = ang;
      mesh.position.z = 0.26;
      mesh.renderOrder = 8;
      platesGrp.add(mesh);

      const g2 = this.buildDiamondPlateGeo(0.11, 0.88);
      const m2 = new THREE.MeshBasicMaterial({
        color: 0xffffff,
        transparent: true,
        opacity: 0.98,
        side: THREE.DoubleSide,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      });
      const core = new THREE.Mesh(g2, m2);
      core.rotation.z = ang;
      core.position.z = 0.28;
      core.renderOrder = 9;
      platesGrp.add(core);
    }

    // 4 outward flying sharp chevron diamond spears
    const spears: { mesh: THREE.Object3D; dx: number; dz: number; speed: number }[] = [];
    for (let i = 0; i < 4; i++) {
      const ang = (i / 4) * Math.PI * 2 + Math.PI / 4;
      const sGeo = this.buildSharpBladeGeo(0.55, 0.12);
      const sMat = new THREE.MeshBasicMaterial({
        color: i % 2 === 0 ? c : 0xfff3b0,
        transparent: true,
        opacity: 0.9,
        side: THREE.DoubleSide,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      });
      const sm = new THREE.Mesh(sGeo, sMat);
      sm.rotation.y = ang;
      sm.position.y = -0.35;
      sm.renderOrder = 7;
      root.add(sm);
      spears.push({ mesh: sm, dx: Math.sin(ang), dz: Math.cos(ang), speed: 2.1 });
    }

    this.fx.push({
      m: root,
      l: 0.34,
      t: 0.34,
      disposeGroup: true,
      martialFx: {
        kind: 'deflect',
        spin: 0.8,
        baseScale: 0.55,
        maxOp: 1,
        grow: 1.05,
        plates: platesGrp,
        spears,
      },
    });

    // Crisp outward octahedral deflect sparks
    const psCap = Math.max(12, this.maxParticles - 3);
    for (let i = 0; i < 8 && this.ps.length < psCap; i++) {
      const ang = yaw + (i / 8) * Math.PI * 2 + rnd(-0.22, 0.22);
      const spd = rnd(1.8, 3.3);
      const sz = rnd(0.022, 0.036);
      this.spawnParticle(
        this.octGeo,
        x + Math.sin(ang) * 0.12,
        y + 0.45,
        z + Math.cos(ang) * 0.12,
        i % 2 === 0 ? 0xfff8dc : c,
        c,
        sz * 0.55,
        sz * 2.1,
        sz * 0.55,
        Math.sin(ang) * spd,
        rnd(0.6, 2.2),
        Math.cos(ang) * spd,
        rnd(0.18, 0.32),
        { opacity: 0.95, grav: 9.5, drag: 5.5, spin: 16, floor: y + 0.03 }
      );
    }
  }

  public guardBreakShatter(x: number, y: number, z: number, c: number, ownerKey?: string): void {
    if (ownerKey) this.cancelGuardBarrier(ownerKey);
    if (this.fx.length >= this.maxFx + 15) return;

    const root = new THREE.Group();
    root.position.set(x, y + 0.45, z);
    this.scene.add(root);

    // Jagged crimson/gold X-split fracture flash
    const platesGrp = new THREE.Group();
    root.add(platesGrp);
    for (let i = 0; i < 3; i++) {
      const ang = (i - 1) * 0.95;
      const g = this.buildDiamondPlateGeo(0.16, 1.12);
      const mat = new THREE.MeshBasicMaterial({
        color: i === 1 ? 0xff4d6d : 0xffd27d,
        transparent: true,
        opacity: 0.95,
        side: THREE.DoubleSide,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      });
      const pm = new THREE.Mesh(g, mat);
      pm.rotation.z = ang;
      pm.rotation.y = (i * Math.PI) / 3;
      pm.renderOrder = 8;
      platesGrp.add(pm);
    }

    this.fx.push({
      m: root,
      l: 0.38,
      t: 0.38,
      disposeGroup: true,
      martialFx: {
        kind: 'shatter',
        spin: 3.4,
        baseScale: 0.65,
        maxOp: 1,
        grow: 1.1,
        plates: platesGrp,
      },
    });

    // Shattering broken shield crystal shards falling with gravity
    for (let i = 0; i < 11 && this.ps.length < this.maxParticles; i++) {
      const ang = (i / 11) * Math.PI * 2 + rnd(-0.25, 0.25);
      const spd = rnd(1.5, 3.4);
      const sz = rnd(0.032, 0.056);
      this.spawnParticle(
        this.octGeo,
        x + Math.sin(ang) * 0.2,
        y + rnd(0.25, 0.68),
        z + Math.cos(ang) * 0.2,
        i % 3 === 0 ? 0xff4d6d : i % 3 === 1 ? 0xffe29a : c,
        0xff4d6d,
        sz * 0.95,
        sz * 1.45,
        sz * 0.28,
        Math.sin(ang) * spd,
        rnd(1.4, 3.2),
        Math.cos(ang) * spd,
        rnd(0.32, 0.56),
        { opacity: 0.95, grav: 13.5, drag: 2.2, spin: 18, floor: y + 0.03 }
      );
    }
  }

  public chargeStarPulse(
    x: number,
    y: number,
    z: number,
    c: number,
    scale = 0.85,
    dur = 0.28
  ): void {
    if (this.fx.length >= this.maxFx + 15) return;
    const root = new THREE.Group();
    root.position.set(x, y, z);
    this.scene.add(root);

    const sigilGrp = new THREE.Group();
    root.add(sigilGrp);
    for (let i = 0; i < 4; i++) {
      const ang = (i / 4) * Math.PI * 2 + Math.PI / 4;
      const bGeo = this.buildSharpBladeGeo(0.68 * scale, 0.12 * scale);
      const bMat = new THREE.MeshBasicMaterial({
        color: i % 2 === 0 ? c : 0xfff8dc,
        transparent: true,
        opacity: 0.86,
        side: THREE.DoubleSide,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      });
      const bm = new THREE.Mesh(bGeo, bMat);
      bm.rotation.y = ang;
      bm.renderOrder = 6;
      sigilGrp.add(bm);
    }

    this.fx.push({
      m: root,
      l: dur,
      t: dur,
      disposeGroup: true,
      martialFx: {
        kind: 'starSigil',
        spin: 2.6,
        baseScale: 0.52,
        maxOp: 0.9,
        grow: 1.05,
        sigil: sigilGrp,
      },
    });
  }

  public skillBurst(
    x: number,
    y: number,
    z: number,
    c: number,
    power = 1,
    yaw = 0,
    isUlt = false
  ): void {
    if (this.fx.length >= this.maxFx + (isUlt ? 28 : 15)) return;
    const pw = isUlt ? Math.max(1.15, Math.min(2.15, power)) : Math.max(0.75, Math.min(1.55, power));
    const root = new THREE.Group();
    root.position.set(x, y, z);
    root.rotation.y = yaw;
    this.scene.add(root);

    // 1. Sharp vertical hexagonal qi prism pillar (never round)
    const pillarsGrp = new THREE.Group();
    root.add(pillarsGrp);
    const pHeight = isUlt ? 3.8 * pw : 2.5 * pw;
    const outerCyl = this.getSharedCylGeo(
      (isUlt ? 0.28 : 0.18) * pw,
      (isUlt ? 0.56 : 0.34) * pw,
      6,
      isUlt
    );
    const outerPMat = new THREE.MeshBasicMaterial({
      color: c,
      transparent: true,
      opacity: isUlt ? 0.7 : 0.48,
      side: THREE.DoubleSide,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    const opMesh = new THREE.Mesh(outerCyl.geo, outerPMat);
    opMesh.scale.set(outerCyl.radiusScale, pHeight, outerCyl.radiusScale);
    opMesh.position.y = pHeight * 0.5;
    opMesh.renderOrder = 6;
    pillarsGrp.add(opMesh);

    const ipHeight = isUlt ? 4.2 * pw : 2.8 * pw;
    const innerCyl = this.getSharedCylGeo(
      (isUlt ? 0.12 : 0.08) * pw,
      (isUlt ? 0.24 : 0.14) * pw,
      4,
      isUlt
    );
    const innerPMat = new THREE.MeshBasicMaterial({
      color: 0xfff8dc,
      transparent: true,
      opacity: isUlt ? 0.92 : 0.88,
      side: THREE.DoubleSide,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    const ipMesh = new THREE.Mesh(innerCyl.geo, innerPMat);
    ipMesh.scale.set(innerCyl.radiusScale, ipHeight, innerCyl.radiusScale);
    ipMesh.position.y = ipHeight * 0.5;
    ipMesh.rotation.y = Math.PI / 4;
    ipMesh.renderOrder = 7;
    pillarsGrp.add(ipMesh);

    // 2. Ground 8-point / 4-point sharp martial blade star (replaces circular ground wave)
    const sigilGrp = new THREE.Group();
    sigilGrp.position.y = 0.06;
    root.add(sigilGrp);
    const bladeGeo = this.getSharedBladeGeo();
    const arms = isUlt ? 8 : 4;
    for (let i = 0; i < arms; i++) {
      const ang = (i / arms) * Math.PI * 2;
      const isMajor = i % 2 === 0;
      const bLen = (isMajor ? (isUlt ? 1.48 : 1.15) : isUlt ? 1.05 : 0.82) * pw;
      const bW = (isMajor ? (isUlt ? 0.24 : 0.19) : isUlt ? 0.17 : 0.13) * pw;
      const bMat = new THREE.MeshBasicMaterial({
        color: isMajor ? c : 0xfff6d4,
        transparent: true,
        opacity: 0.92,
        side: THREE.DoubleSide,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      });
      const bm = new THREE.Mesh(bladeGeo, bMat);
      bm.scale.set(bW, 1, bLen);
      bm.rotation.y = ang;
      bm.renderOrder = 6;
      sigilGrp.add(bm);
    }

    // 3. Outward diagonal diamond energy spears
    const diamondGeo = this.getSharedDiamondGeo();
    const spears: { mesh: THREE.Object3D; dx: number; dz: number; speed: number }[] = [];
    const spearCount = isUlt ? 8 : 4;
    for (let i = 0; i < spearCount; i++) {
      const ang = (i / spearCount) * Math.PI * 2 + Math.PI / spearCount;
      const spW = (isUlt ? 0.21 : 0.15) * pw;
      const spH = (isUlt ? 1.02 : 0.72) * pw;
      const spMat = new THREE.MeshBasicMaterial({
        color: i % 2 === 0 ? 0xfff8dc : c,
        transparent: true,
        opacity: 0.94,
        side: THREE.DoubleSide,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      });
      const sm = new THREE.Mesh(diamondGeo, spMat);
      sm.scale.set(spW, spH, 1);
      sm.position.set(Math.sin(ang) * 0.26 * pw, 0.38 * pw, Math.cos(ang) * 0.26 * pw);
      sm.rotation.y = ang;
      sm.rotation.x = -0.35;
      sm.renderOrder = 7;
      root.add(sm);
      spears.push({ mesh: sm, dx: Math.sin(ang), dz: Math.cos(ang), speed: (isUlt ? 3.4 : 1.9) * pw });
    }

    const life = isUlt ? 0.72 : 0.44;
    this.fx.push({
      m: root,
      l: life,
      t: life,
      disposeGroup: true,
      martialFx: {
        kind: 'skillBurst',
        spin: isUlt ? 3.4 : 2.1,
        baseScale: isUlt ? 0.78 : 0.58,
        maxOp: 1,
        grow: isUlt ? 1.68 : 0.95,
        pillars: pillarsGrp,
        sigil: sigilGrp,
        spears,
      },
    });

    // Sharp octahedral sparks rising skyward
    const nSparks = isUlt ? 14 : 6;
    for (let i = 0; i < nSparks && this.ps.length < this.maxParticles; i++) {
      const ang = (i / nSparks) * Math.PI * 2 + rnd(-0.22, 0.22);
      const spd = rnd(1.2, 3.1) * pw;
      const sz = rnd(0.028, 0.048) * pw;
      this.spawnParticle(
        this.octGeo,
        x + Math.sin(ang) * 0.16,
        y + rnd(0.15, 0.65),
        z + Math.cos(ang) * 0.16,
        i % 2 === 0 ? 0xfff8dc : c,
        c,
        sz * 0.55,
        sz * 2.4,
        sz * 0.55,
        Math.sin(ang) * spd,
        rnd(2.6, 5.2) * pw,
        Math.cos(ang) * spd,
        rnd(0.28, 0.48),
        { opacity: 0.95, grav: 6.5, drag: 3.6, spin: 14, floor: y + 0.03 }
      );
    }
  }

  public cancelUltimateAura(ownerKey: string): void {
    if (!ownerKey) return;
    for (let i = this.fx.length - 1; i >= 0; i--) {
      const f = this.fx[i];
      if (f.martialFx?.kind === 'ultimateAura' && f.martialFx.ownerKey === ownerKey) {
        this.scene.remove(f.m);
        this.disposeObjectTree(f.m);
        this.fx.splice(i, 1);
      }
    }
  }

  public cancelAllUltimateAuras(): void {
    for (let i = this.fx.length - 1; i >= 0; i--) {
      const f = this.fx[i];
      if (f.martialFx?.kind === 'ultimateAura') {
        this.scene.remove(f.m);
        this.disposeObjectTree(f.m);
        this.fx.splice(i, 1);
      }
    }
  }

  public syncUltimateAura(ownerKey: string, x: number, y: number, z: number, dt = 0): void {
    if (!ownerKey) return;
    for (let i = 0; i < this.fx.length; i++) {
      const f = this.fx[i];
      if (f.martialFx?.kind === 'ultimateAura' && f.martialFx.ownerKey === ownerKey) {
        f.m.position.set(x, y, z);
        if (dt > 0 && f.martialFx.tier === 'ult' && f.t > f.l * 0.22 && this.ps.length < Math.max(10, this.maxParticles - 12)) {
          f.martialFx.sparkAcc = (f.martialFx.sparkAcc || 0) + dt;
          if (f.martialFx.sparkAcc >= 0.075) {
            f.martialFx.sparkAcc = 0;
            const ang = rnd(0, Math.PI * 2);
            const rad = rnd(0.24, 0.44);
            const sz = rnd(0.016, 0.028);
            const col = f.martialFx.color ?? 0xffe488;
            this.spawnParticle(
              this.octGeo,
              x + Math.sin(ang) * rad,
              y + rnd(0.08, 0.42),
              z + Math.cos(ang) * rad,
              Math.random() < 0.35 ? 0xfff8dc : col,
              col,
              sz * 0.5,
              sz * 2.2,
              sz * 0.5,
              Math.sin(ang) * 0.18,
              rnd(1.35, 2.35),
              Math.cos(ang) * 0.18,
              rnd(0.2, 0.32),
              { opacity: 0.92, grav: -0.6, drag: 2.2, spin: 12, floor: y + 0.02 }
            );
          }
        }
      }
    }
  }

  public ultimateAura(
    x: number,
    y: number,
    z: number,
    c: number,
    tier: 'ult' | 's2' | 'charge' = 'ult',
    yaw = 0,
    dur = 1.25,
    ownerKey?: string
  ): void {
    if (ownerKey) this.cancelUltimateAura(ownerKey);
    const isUlt = tier === 'ult';
    if (this.fx.length >= this.maxFx + (isUlt ? 28 : 15)) return;

    const life = Math.max(0.45, Math.min(2.4, dur));
    const pw = isUlt ? 1.14 : tier === 's2' ? 0.92 : 0.88;

    const root = new THREE.Group();
    root.position.set(x, y, z);
    root.rotation.y = yaw;
    this.scene.add(root);

    // 1. Open-ended translucent inner qi sheath wrapping the disciple's body
    const sheathGrp = new THREE.Group();
    root.add(sheathGrp);
    const outerSheathH = (isUlt ? 1.72 : 1.32) * pw;
    const outerSheathCyl = this.getSharedCylGeo(0.24 * pw, 0.44 * pw, 6, true);
    const outerSheathMat = new THREE.MeshBasicMaterial({
      color: c,
      transparent: true,
      opacity: isUlt ? 0.34 : 0.24,
      side: THREE.DoubleSide,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    outerSheathMat.userData.baseOp = isUlt ? 0.34 : 0.24;
    const outerSheath = new THREE.Mesh(outerSheathCyl.geo, outerSheathMat);
    outerSheath.scale.set(outerSheathCyl.radiusScale, outerSheathH, outerSheathCyl.radiusScale);
    outerSheath.position.y = (isUlt ? 0.86 : 0.66) * pw;
    outerSheath.renderOrder = 5;
    sheathGrp.add(outerSheath);

    const innerSheathH = (isUlt ? 1.95 : 1.48) * pw;
    const innerSheathCyl = this.getSharedCylGeo(0.14 * pw, 0.28 * pw, 6, true);
    const innerSheathMat = new THREE.MeshBasicMaterial({
      color: 0xfff8dc,
      transparent: true,
      opacity: isUlt ? 0.4 : 0.28,
      side: THREE.DoubleSide,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    innerSheathMat.userData.baseOp = isUlt ? 0.4 : 0.28;
    const innerSheath = new THREE.Mesh(innerSheathCyl.geo, innerSheathMat);
    innerSheath.scale.set(innerSheathCyl.radiusScale, innerSheathH, innerSheathCyl.radiusScale);
    innerSheath.position.y = (isUlt ? 0.97 : 0.74) * pw;
    innerSheath.rotation.y = Math.PI / 6;
    innerSheath.renderOrder = 6;
    sheathGrp.add(innerSheath);

    // 2. Swirling spiral qi-flame diamond blades ascending around character
    const bladesGrp = new THREE.Group();
    root.add(bladesGrp);
    const diamondGeo = this.getSharedDiamondGeo();
    const bladeCount = isUlt ? 8 : 4;
    for (let i = 0; i < bladeCount; i++) {
      const ang = (i / bladeCount) * Math.PI * 2;
      const rad = (isUlt ? 0.46 : 0.32) * pw;
      const bWrap = new THREE.Group();
      bWrap.position.set(Math.sin(ang) * rad, (0.44 + (i % 2) * 0.18) * pw, Math.cos(ang) * rad);
      bWrap.rotation.y = ang + 0.32;
      bWrap.rotation.x = -0.22;
      bWrap.rotation.z = 0.26;
      const bCol = i % 2 === 0 ? c : 0xfff5d0;
      const bOp = i % 2 === 0 ? (isUlt ? 0.86 : 0.62) : isUlt ? 0.76 : 0.5;
      const bMat = new THREE.MeshBasicMaterial({
        color: bCol,
        transparent: true,
        opacity: bOp,
        side: THREE.DoubleSide,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      });
      bMat.userData.baseOp = bOp;
      const bm = new THREE.Mesh(diamondGeo, bMat);
      bm.scale.set((isUlt ? 0.2 : 0.16) * pw, (isUlt ? 1.06 : 0.66) * pw, 1);
      bm.renderOrder = 6;
      bWrap.add(bm);
      bladesGrp.add(bWrap);
    }

    // 3. Rotating ground martial star + thin polygonal qi ring underfoot
    const sigilGrp = new THREE.Group();
    sigilGrp.position.y = 0.045;
    root.add(sigilGrp);
    const bladeGeo = this.getSharedBladeGeo();
    const armCount = isUlt ? 8 : 4;
    for (let i = 0; i < armCount; i++) {
      const ang = (i / armCount) * Math.PI * 2;
      const isMajor = i % 2 === 0;
      const sOp = isMajor ? 0.88 : 0.72;
      const sMat = new THREE.MeshBasicMaterial({
        color: isMajor ? c : 0xfff8dc,
        transparent: true,
        opacity: sOp,
        side: THREE.DoubleSide,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      });
      sMat.userData.baseOp = sOp;
      const sm = new THREE.Mesh(bladeGeo, sMat);
      sm.scale.set(
        (isMajor ? (isUlt ? 0.14 : 0.11) : isUlt ? 0.1 : 0.075) * pw,
        1,
        (isMajor ? (isUlt ? 0.96 : 0.74) : isUlt ? 0.7 : 0.54) * pw
      );
      sm.rotation.y = ang;
      sm.renderOrder = 5;
      sigilGrp.add(sm);
    }

    const polyIn = (isUlt ? 0.72 : 0.56) * pw;
    const polyOut = (isUlt ? 0.84 : 0.63) * pw;
    const polyRingGeo = this.getSharedRingGeo(polyIn / polyOut, isUlt ? 8 : 6);
    const polyRingMat = new THREE.MeshBasicMaterial({
      color: isUlt ? 0xfff3c4 : c,
      transparent: true,
      opacity: isUlt ? 0.82 : 0.55,
      side: THREE.DoubleSide,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    polyRingMat.userData.baseOp = isUlt ? 0.82 : 0.55;
    const polyRing = new THREE.Mesh(polyRingGeo, polyRingMat);
    polyRing.scale.setScalar(polyOut);
    polyRing.rotation.x = -Math.PI / 2;
    polyRing.renderOrder = 5;
    sigilGrp.add(polyRing);

    if (isUlt) {
      const innerRingGeo = this.getSharedRingGeo(0.42 / 0.52, 6);
      const innerRingMat = new THREE.MeshBasicMaterial({
        color: c,
        transparent: true,
        opacity: 0.78,
        side: THREE.DoubleSide,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      });
      innerRingMat.userData.baseOp = 0.78;
      const innerRing = new THREE.Mesh(innerRingGeo, innerRingMat);
      innerRing.scale.setScalar(0.52 * pw);
      innerRing.rotation.x = -Math.PI / 2;
      innerRing.position.y = 0.02;
      innerRing.renderOrder = 5;
      sigilGrp.add(innerRing);
    }

    // 4. Orbiting elevated spirit talisman seals for Ult
    let sealsGrp: THREE.Group | undefined;
    if (isUlt) {
      sealsGrp = new THREE.Group();
      sealsGrp.position.y = 0.72 * pw;
      root.add(sealsGrp);
      const sealCount = 6;
      for (let i = 0; i < sealCount; i++) {
        const ang = (i / sealCount) * Math.PI * 2 + Math.PI / 6;
        const rad = 0.58 * pw;
        const dOp = 0.9;
        const dMat = new THREE.MeshBasicMaterial({
          color: i % 2 === 0 ? 0xfff8dc : c,
          transparent: true,
          opacity: dOp,
          side: THREE.DoubleSide,
          depthWrite: false,
          blending: THREE.AdditiveBlending,
        });
        dMat.userData.baseOp = dOp;
        const dm = new THREE.Mesh(diamondGeo, dMat);
        dm.scale.set(0.14 * pw, 0.3 * pw, 1);
        dm.position.set(Math.sin(ang) * rad, ((i % 2) * 2 - 1) * 0.2 * pw, Math.cos(ang) * rad);
        dm.rotation.y = ang;
        dm.rotation.x = 0.28;
        dm.renderOrder = 7;
        sealsGrp.add(dm);
      }
    }

    this.fx.push({
      m: root,
      l: life,
      t: life,
      disposeGroup: true,
      martialFx: {
        kind: 'ultimateAura',
        ownerKey,
        tier,
        color: c,
        sparkAcc: 0,
        spin: isUlt ? 5.2 : 3.2,
        baseScale: 1,
        maxOp: 1,
        grow: isUlt ? 0.24 : 0.1,
        sheath: sheathGrp,
        blades: bladesGrp,
        seals: sealsGrp,
        sigil: sigilGrp,
      },
    });

    // Initial ignition flash + rising qi burst
    this.flash(x, y + 0.58, z, isUlt ? 0xfff8dc : c, isUlt ? 0.68 : 0.34, 0.16);
    this.chargeStarPulse(x, y + 0.05, z, c, isUlt ? 1.55 : 0.86, 0.38);
    const nInit = isUlt ? 10 : 4;
    const psCap = Math.max(12, this.maxParticles - 3);
    for (let i = 0; i < nInit && this.ps.length < psCap; i++) {
      const ang = (i / nInit) * Math.PI * 2 + rnd(-0.2, 0.2);
      const rad = rnd(0.18, 0.42);
      const sz = rnd(0.022, 0.042) * pw;
      this.spawnParticle(
        this.octGeo,
        x + Math.sin(ang) * rad,
        y + rnd(0.1, 0.45),
        z + Math.cos(ang) * rad,
        i % 2 === 0 ? 0xfff8dc : c,
        c,
        sz * 0.52,
        sz * 2.3,
        sz * 0.52,
        Math.sin(ang) * rnd(0.42, 1.05),
        rnd(2.1, 4.1) * pw,
        Math.cos(ang) * rnd(0.42, 1.05),
        rnd(0.28, 0.44),
        { opacity: 0.94, grav: 1.4, drag: 2.8, spin: 13, floor: y + 0.03 }
      );
    }
  }

  /**
   * Summons a colossal class-signature 3D phantom weapon / sacred construct during an Ultimate release.
   */
  public summonedWeaponUlt(
    ln: number,
    x: number,
    y: number,
    z: number,
    yaw: number,
    c: number,
    scale = 1
  ): void {
    if (this.fx.length >= this.maxFx + 35) return;
    const sc = Math.max(0.75, Math.min(1.5, scale));
    const root = new THREE.Group();
    root.position.set(x, y, z);
    root.rotation.y = yaw;
    this.scene.add(root);

    const mkAdd = (
      geo: THREE.BufferGeometry,
      col: number,
      op: number,
      px = 0,
      py = 0,
      pz = 0,
      parent: THREE.Object3D = root,
      ro = 8,
      sx = 1,
      sy = 1,
      sz = 1
    ): THREE.Mesh => {
      const mat = new THREE.MeshBasicMaterial({
        color: col,
        transparent: true,
        opacity: op,
        side: THREE.DoubleSide,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      });
      mat.userData.baseOp = op;
      const m = new THREE.Mesh(geo, mat);
      m.position.set(px, py, pz);
      if (sx !== 1 || sy !== 1 || sz !== 1) m.scale.set(sx, sy, sz);
      m.renderOrder = ro;
      parent.add(m);
      return m;
    };

    const mkBox = (
      w: number,
      h: number,
      d: number,
      col: number,
      op: number,
      px = 0,
      py = 0,
      pz = 0,
      parent: THREE.Object3D = root,
      ro = 8
    ) => mkAdd(this.boxGeo, col, op, px, py, pz, parent, ro, w, h, d);

    const mkOct = (
      r: number,
      detail: number,
      col: number,
      op: number,
      px = 0,
      py = 0,
      pz = 0,
      parent: THREE.Object3D = root,
      ro = 8
    ) => mkAdd(this.getSharedOctGeo(detail), col, op, px, py, pz, parent, ro, r, r, r);

    const mkCone = (
      r: number,
      h: number,
      seg: number,
      open: boolean,
      col: number,
      op: number,
      px = 0,
      py = 0,
      pz = 0,
      parent: THREE.Object3D = root,
      ro = 8
    ) => mkAdd(this.getSharedConeGeo(seg, open), col, op, px, py, pz, parent, ro, r, h, r);

    const mkCyl = (
      rTop: number,
      rBot: number,
      h: number,
      seg: number,
      open: boolean,
      col: number,
      op: number,
      px = 0,
      py = 0,
      pz = 0,
      parent: THREE.Object3D = root,
      ro = 8
    ) => {
      const { geo, radiusScale } = this.getSharedCylGeo(rTop, rBot, seg, open);
      return mkAdd(geo, col, op, px, py, pz, parent, ro, radiusScale, h, radiusScale);
    };

    const mkTorus = (
      rad: number,
      tube: number,
      rSeg: number,
      tSeg: number,
      col: number,
      op: number,
      px = 0,
      py = 0,
      pz = 0,
      parent: THREE.Object3D = root,
      arc = Math.PI * 2,
      ro = 8
    ) => mkAdd(this.getSharedTorusGeo(rad, tube, rSeg, tSeg, arc), col, op, px, py, pz, parent, ro, rad, rad, rad);

    const bladeGeo = this.getSharedBladeGeo();
    const diamondGeo = this.getSharedDiamondGeo();

    const primary = new THREE.Group();
    root.add(primary);
    const halo = new THREE.Group();
    halo.position.y = 0.08;
    root.add(halo);
    const pillar = new THREE.Group();
    root.add(pillar);
    let secondary: THREE.Object3D | undefined;
    const subs: { mesh: THREE.Object3D; dx: number; dy: number; dz: number; spin: number; phase: number }[] = [];

    const mainCol = c || 0xffe07a;
    const goldCol = 0xffe488;
    const whiteCol = 0xfff8dc;
    let life = 1.08;

    // Shared grand ground 8-point martial seal + towering open-ended sky pillar
    const addGroundSeal = (outerCol: number, innerCol: number, radMul = 1): void => {
      const rOutRad = 1.22 * sc * radMul;
      const rOut = mkAdd(
        this.getSharedRingGeo(1.06 / 1.34, 8),
        outerCol,
        0.8,
        0,
        0,
        0,
        halo,
        6,
        rOutRad,
        rOutRad,
        rOutRad
      );
      rOut.rotation.x = -Math.PI / 2;
      const rInRad = 0.71 * sc * radMul;
      const rIn = mkAdd(
        this.getSharedRingGeo(0.6 / 0.78, 8),
        innerCol,
        0.84,
        0,
        0.02,
        0,
        halo,
        6,
        rInRad,
        rInRad,
        rInRad
      );
      rIn.rotation.x = -Math.PI / 2;
      for (let i = 0; i < 8; i++) {
        const ang = (i / 8) * Math.PI * 2;
        const major = i % 2 === 0;
        const bLen = (major ? 1.24 : 0.88) * sc * radMul;
        const bW = (major ? 0.17 : 0.11) * sc * radMul;
        const star = mkAdd(
          bladeGeo,
          major ? outerCol : whiteCol,
          major ? 0.8 : 0.68,
          0,
          0.03,
          0,
          halo,
          6,
          bW,
          1,
          bLen
        );
        star.rotation.y = ang;
      }
    };

    const addSkyPillar = (col: number, coreCol = whiteCol, height = 4.6, rad = 0.62): void => {
      const pH = height * 0.78 * sc;
      const pR = rad * 0.8 * sc;
      mkCyl(pR * 0.28, pR, pH, 8, true, col, 0.36, 0, pH * 0.5, 0, pillar, 5);
      const core = mkCyl(
        pR * 0.11,
        pR * 0.42,
        pH + 0.42 * sc,
        6,
        true,
        coreCol,
        0.54,
        0,
        (pH + 0.42 * sc) * 0.5,
        0,
        pillar,
        6
      );
      core.rotation.y = Math.PI / 6;
    };

    if (ln === 0) {
      // Colossal Celestial Spirit Jian plunging from the heavens + 8-sword array
      life = 1.12;
      const sword = primary;
      sword.position.y = 3.4 * sc;
      mkBox(0.28 * sc, 2.45 * sc, 0.08 * sc, mainCol, 0.86, 0, 1.45 * sc, 0, sword);
      mkBox(0.11 * sc, 2.35 * sc, 0.1 * sc, whiteCol, 0.96, 0, 1.45 * sc, 0, sword);
      const tip = mkCone(0.2 * sc, 0.68 * sc, 4, false, whiteCol, 0.95, 0, -0.08 * sc, 0, sword);
      tip.rotation.x = Math.PI;
      mkBox(1.04 * sc, 0.15 * sc, 0.18 * sc, goldCol, 0.92, 0, 2.68 * sc, 0, sword);
      mkCyl(0.065 * sc, 0.065 * sc, 0.55 * sc, 6, false, goldCol, 0.88, 0, 2.98 * sc, 0, sword);
      mkOct(0.18 * sc, 0, mainCol, 0.95, 0, 2.68 * sc, 0, sword);

      addGroundSeal(mainCol, goldCol, 1.08);
      addSkyPillar(mainCol, whiteCol, 5.1, 0.68);

      for (let i = 0; i < 8; i++) {
        const ang = (i / 8) * Math.PI * 2 + Math.PI / 8;
        const rad = (i % 2 === 0 ? 0.92 : 0.68) * sc;
        const sub = new THREE.Group();
        sub.position.set(Math.sin(ang) * rad, (2.15 + (i % 2) * 0.35) * sc, Math.cos(ang) * rad);
        mkBox(0.095 * sc, 0.96 * sc, 0.036 * sc, i % 2 === 0 ? whiteCol : mainCol, 0.9, 0, 0.45 * sc, 0, sub);
        const sTip = mkCone(0.082 * sc, 0.28 * sc, 4, false, goldCol, 0.94, 0, -0.14 * sc, 0, sub);
        sTip.rotation.x = Math.PI;
        mkBox(0.36 * sc, 0.065 * sc, 0.075 * sc, goldCol, 0.88, 0, 0.92 * sc, 0, sub);
        root.add(sub);
        subs.push({ mesh: sub, dx: Math.sin(ang), dy: -1.45, dz: Math.cos(ang), spin: 3.8, phase: ang });
      }
    } else if (ln === 1) {
      // Giant Xuanwu Golden-Jade Imperial Bastion Shield + Sanctuary Fortress Dome + 6 Shield Monoliths
      life = 1.15;
      primary.position.set(0, 1.15 * sc, 0.22 * sc);
      mkBox(1.52 * sc, 1.68 * sc, 0.18 * sc, mainCol, 0.78, 0, 0, 0, primary);
      mkBox(1.68 * sc, 0.2 * sc, 0.22 * sc, goldCol, 0.92, 0, 0.78 * sc, 0, primary);
      mkBox(1.02 * sc, 0.18 * sc, 0.22 * sc, goldCol, 0.92, 0, -0.78 * sc, 0, primary);
      mkTorus(0.48 * sc, 0.055 * sc, 4, 8, whiteCol, 0.94, 0, 0, 0.12 * sc, primary);
      mkOct(0.28 * sc, 0, mainCol, 0.96, 0, 0, 0.15 * sc, primary);

      secondary = new THREE.Group();
      secondary.position.y = 0.9 * sc;
      root.add(secondary);
      mkCyl(1.12 * sc, 1.38 * sc, 1.65 * sc, 8, true, mainCol, 0.34, 0, 0, 0, secondary, 6);
      const domeRing = mkTorus(1.22 * sc, 0.05 * sc, 4, 8, goldCol, 0.88, 0, 0.78 * sc, 0, secondary);
      domeRing.rotation.x = Math.PI / 2;

      addGroundSeal(goldCol, mainCol, 1.15);
      addSkyPillar(goldCol, whiteCol, 4.4, 0.74);

      for (let i = 0; i < 6; i++) {
        const ang = (i / 6) * Math.PI * 2 + Math.PI / 6;
        const p = new THREE.Group();
        p.position.set(Math.sin(ang) * 1.14 * sc, 0.65 * sc, Math.cos(ang) * 1.14 * sc);
        p.rotation.y = ang;
        mkBox(0.4 * sc, 1.3 * sc, 0.12 * sc, i % 2 === 0 ? goldCol : mainCol, 0.82, 0, 0, 0, p);
        mkCone(0.22 * sc, 0.38 * sc, 4, false, whiteCol, 0.9, 0, 0.84 * sc, 0, p);
        root.add(p);
        subs.push({ mesh: p, dx: Math.sin(ang), dy: 0, dz: Math.cos(ang), spin: 0, phase: ang });
      }
    } else if (ln === 2) {
      // Colossal Solar-Arcane Crown Spire + Counter-Rotating Twin Torus Halos + 6 Elemental Crystal Meteors
      life = 1.14;
      primary.position.y = 2.15 * sc;
      const spire = mkCone(0.56 * sc, 2.25 * sc, 6, false, mainCol, 0.84, 0, 0, 0, primary);
      spire.rotation.x = Math.PI;
      mkOct(0.36 * sc, 0, whiteCol, 0.96, 0, 1.18 * sc, 0, primary);

      secondary = new THREE.Group();
      secondary.position.y = 1.45 * sc;
      root.add(secondary);
      const t1 = mkTorus(1.18 * sc, 0.048 * sc, 4, 12, goldCol, 0.9, 0, 0, 0, secondary);
      t1.rotation.x = Math.PI / 2;
      const t2 = mkTorus(0.84 * sc, 0.04 * sc, 4, 8, 0xff5a2a, 0.9, 0, 0.35 * sc, 0, secondary);
      t2.rotation.x = Math.PI / 2.2;

      addGroundSeal(mainCol, goldCol, 1.15);
      addSkyPillar(0xff6b2e, whiteCol, 5.2, 0.72);

      const elemCols = [0xff6b2e, 0x58e8ff, 0x9c6cff, 0xffe066, 0x5eff9c, 0xff4988];
      for (let i = 0; i < 6; i++) {
        const ang = (i / 6) * Math.PI * 2;
        const orb = mkOct(
          0.2 * sc,
          0,
          elemCols[i],
          0.95,
          Math.sin(ang) * 1.08 * sc,
          1.25 * sc,
          Math.cos(ang) * 1.08 * sc
        );
        subs.push({ mesh: orb, dx: Math.sin(ang), dy: 0, dz: Math.cos(ang), spin: 6.2, phase: ang });
      }
    } else if (ln === 3) {
      // Giant Floating Jade Immortal Elixir Gourd pouring a grand Sanctuary Light Pillar + 10-Petal Lotus
      life = 1.14;
      primary.position.y = 2.15 * sc;
      primary.rotation.z = 0.34;
      mkOct(0.48 * sc, 1, mainCol, 0.84, 0, -0.26 * sc, 0, primary);
      mkOct(0.34 * sc, 1, whiteCol, 0.92, 0, 0.34 * sc, 0, primary);
      mkTorus(0.4 * sc, 0.045 * sc, 4, 12, goldCol, 0.92, 0, 0.06 * sc, 0, primary).rotation.x = Math.PI / 2;
      const spout = mkCyl(0.14 * sc, 0.36 * sc, 2.25 * sc, 8, true, mainCol, 0.64, 0, -1.2 * sc, 0, primary);
      spout.rotation.z = -0.34;

      addGroundSeal(0xff94d2, mainCol, 1.12);
      addSkyPillar(mainCol, 0xffd2ec, 4.7, 0.66);

      for (let i = 0; i < 10; i++) {
        const ang = (i / 10) * Math.PI * 2;
        const rad = (i % 2 === 0 ? 1.06 : 0.78) * sc;
        const petal = mkCone(
          0.2 * sc,
          0.72 * sc,
          4,
          false,
          i % 2 === 0 ? 0xff94d2 : mainCol,
          0.88,
          Math.sin(ang) * rad,
          0.34 * sc,
          Math.cos(ang) * rad
        );
        petal.rotation.z = -Math.sin(ang) * 0.68;
        petal.rotation.x = Math.cos(ang) * 0.68;
        subs.push({ mesh: petal, dx: Math.sin(ang), dy: 0.55, dz: Math.cos(ang), spin: 2.5, phase: ang });
      }
    } else if (ln === 4) {
      // Colossal Sky Bagua War-Bow Array + 9 Raining Lightning Spirit Spears & Central Sky-Lance
      life = 1.08;
      primary.position.y = 2.75 * sc;
      const baguaRing = mkTorus(1.28 * sc, 0.065 * sc, 4, 8, goldCol, 0.92, 0, 0, 0, primary);
      baguaRing.rotation.x = Math.PI / 2;
      const bowArc = mkTorus(1.12 * sc, 0.068 * sc, 4, 14, mainCol, 0.94, 0, 0.18 * sc, 0, primary, Math.PI * 1.18);
      bowArc.rotation.z = -Math.PI * 0.59;
      bowArc.rotation.x = Math.PI / 2;
      mkBox(2.08 * sc, 0.03 * sc, 0.03 * sc, whiteCol, 0.9, 0, 0.18 * sc, 0, primary);

      addGroundSeal(goldCol, 0x70f4ff, 1.15);
      addSkyPillar(0x70f4ff, whiteCol, 5.2, 0.66);

      for (let i = 0; i < 9; i++) {
        const isCenter = i === 0;
        const ang = (i / 8) * Math.PI * 2;
        const rad = isCenter ? 0 : 0.72 * sc;
        const arr = new THREE.Group();
        arr.position.set(Math.sin(ang) * rad, (isCenter ? 2.55 : 2.3 + (i % 2) * 0.35) * sc, Math.cos(ang) * rad);
        const thick = isCenter ? 0.055 : 0.034;
        const len = isCenter ? 1.45 : 0.98;
        mkCyl(
          thick * sc,
          thick * sc,
          len * sc,
          6,
          false,
          isCenter ? whiteCol : i % 2 === 0 ? goldCol : 0x70f4ff,
          0.94,
          0,
          len * 0.5 * sc,
          0,
          arr
        );
        const head = mkCone(
          (isCenter ? 0.16 : 0.1) * sc,
          (isCenter ? 0.42 : 0.3) * sc,
          4,
          false,
          whiteCol,
          0.96,
          0,
          0,
          0,
          arr
        );
        head.rotation.x = Math.PI;
        root.add(arr);
        subs.push({ mesh: arr, dx: 0, dy: -2.85, dz: 0, spin: 4.5, phase: ang });
      }
    } else if (ln === 5) {
      // Colossal Orbital Brass Siege Bombard + 3 Spinning Clockwork Gear Halos + 4 Turret Drones
      life = 1.12;
      primary.position.y = 2.65 * sc;
      mkCyl(0.38 * sc, 0.5 * sc, 1.28 * sc, 8, false, goldCol, 0.9, 0, 0.34 * sc, 0, primary);
      mkCyl(0.56 * sc, 0.44 * sc, 0.34 * sc, 8, false, mainCol, 0.94, 0, -0.36 * sc, 0, primary);
      mkCyl(0.24 * sc, 0.46 * sc, 2.75 * sc, 8, true, 0xff8c38, 0.76, 0, -1.55 * sc, 0, primary);

      secondary = new THREE.Group();
      secondary.position.y = 2.15 * sc;
      root.add(secondary);
      const gear1 = mkTorus(1.12 * sc, 0.06 * sc, 4, 8, goldCol, 0.9, 0, 0, 0, secondary);
      gear1.rotation.x = Math.PI / 2;
      const gear2 = mkTorus(0.76 * sc, 0.048 * sc, 4, 6, 0x58e2c4, 0.92, 0, -0.35 * sc, 0, secondary);
      gear2.rotation.x = Math.PI / 2;
      const gear3 = mkTorus(0.52 * sc, 0.04 * sc, 4, 8, whiteCol, 0.88, 0, -0.68 * sc, 0, secondary);
      gear3.rotation.x = Math.PI / 2;

      addGroundSeal(mainCol, 0xff8c38, 1.12);
      addSkyPillar(0xff8c38, 0x58e2c4, 4.8, 0.68);

      for (let i = 0; i < 4; i++) {
        const ang = (i / 4) * Math.PI * 2 + Math.PI / 4;
        const drone = new THREE.Group();
        drone.position.set(Math.sin(ang) * 1.02 * sc, 1.45 * sc, Math.cos(ang) * 1.02 * sc);
        drone.rotation.y = ang;
        mkOct(0.18 * sc, 0, goldCol, 0.92, 0, 0, 0, drone);
        mkCyl(0.06 * sc, 0.14 * sc, 1.45 * sc, 6, true, 0x58e2c4, 0.7, 0, -0.78 * sc, 0, drone);
        root.add(drone);
        subs.push({ mesh: drone, dx: Math.sin(ang), dy: 0, dz: Math.cos(ang), spin: 3.2, phase: ang });
      }
    } else if (ln === 6) {
      // Titanic Crimson-Gold Dragon Greatsword cleaving through a giant earth-split arc + 8 Magma Shards
      life = 1.12;
      primary.position.set(0, 0.18 * sc, -0.5 * sc);
      primary.rotation.x = -1.48;
      const bladeWrap = new THREE.Group();
      bladeWrap.position.y = 0.36 * sc;
      primary.add(bladeWrap);
      mkBox(0.48 * sc, 2.85 * sc, 0.13 * sc, mainCol, 0.86, 0, 1.65 * sc, 0, bladeWrap);
      mkBox(0.18 * sc, 2.75 * sc, 0.16 * sc, whiteCol, 0.96, 0, 1.6 * sc, 0, bladeWrap);
      mkCone(0.34 * sc, 0.78 * sc, 4, false, goldCol, 0.94, 0, 3.42 * sc, 0, bladeWrap);
      mkBox(1.18 * sc, 0.2 * sc, 0.22 * sc, goldCol, 0.92, 0, 0.26 * sc, 0, bladeWrap);
      mkCyl(0.08 * sc, 0.08 * sc, 0.62 * sc, 6, false, 0xff8c38, 0.88, 0, -0.1 * sc, 0, bladeWrap);

      addGroundSeal(mainCol, goldCol, 1.18);
      addSkyPillar(mainCol, 0xff8c38, 4.8, 0.7);

      for (let i = 0; i < 8; i++) {
        const ang = (i / 8) * Math.PI * 2 + Math.PI / 8;
        const rad = (i % 2 === 0 ? 0.88 : 0.62) * sc;
        const shard = mkCone(
          0.18 * sc,
          (i % 2 === 0 ? 0.96 : 0.7) * sc,
          4,
          false,
          i % 2 === 0 ? goldCol : mainCol,
          0.9,
          Math.sin(ang) * rad,
          0.38 * sc,
          Math.cos(ang) * rad
        );
        shard.rotation.z = -Math.sin(ang) * 0.48;
        shard.rotation.x = Math.cos(ang) * 0.48;
        subs.push({ mesh: shard, dx: Math.sin(ang), dy: 0.35, dz: Math.cos(ang), spin: 0, phase: ang });
      }
    } else if (ln === 7) {
      // Colossal Azure Dragon Spirit Spear lunging through 5 giant spiraling sonic vortex rings + flanking lances
      life = 1.08;
      primary.position.set(0, 0.92 * sc, -1.6 * sc);
      primary.rotation.x = Math.PI * 0.5;
      mkCyl(0.075 * sc, 0.092 * sc, 2.55 * sc, 6, false, goldCol, 0.88, 0, -0.3 * sc, 0, primary);
      mkCone(0.26 * sc, 1.25 * sc, 4, false, mainCol, 0.96, 0, 1.54 * sc, 0, primary);
      mkCone(0.14 * sc, 1.12 * sc, 4, false, whiteCol, 0.98, 0, 1.54 * sc, 0, primary);
      mkOct(0.22 * sc, 0, 0x8ef2ff, 0.95, 0, 0.92 * sc, 0, primary);

      for (const sx of [-0.62, 0.62]) {
        const subLance = new THREE.Group();
        subLance.position.set(sx * sc, 0.92 * sc, -1.1 * sc);
        subLance.rotation.x = Math.PI * 0.5;
        mkCyl(0.04 * sc, 0.05 * sc, 1.65 * sc, 6, false, 0x8ef2ff, 0.82, 0, 0, 0, subLance);
        mkCone(0.14 * sc, 0.64 * sc, 4, false, whiteCol, 0.9, 0, 1.05 * sc, 0, subLance);
        root.add(subLance);
        subs.push({ mesh: subLance, dx: 0, dy: 0, dz: 2.1, spin: 6.5, phase: sx });
      }

      for (let i = 0; i < 5; i++) {
        const ring = mkTorus(
          (0.46 + i * 0.2) * sc,
          0.04 * sc,
          4,
          14,
          i % 2 === 0 ? mainCol : whiteCol,
          0.88,
          0,
          0.92 * sc,
          (-0.35 + i * 0.42) * sc
        );
        subs.push({ mesh: ring, dx: 0, dy: 0, dz: 1.75, spin: 8.5, phase: i });
      }
      addGroundSeal(mainCol, 0x8ef2ff, 1.12);
      addSkyPillar(mainCol, whiteCol, 4.5, 0.58);
    } else if (ln === 8) {
      // Twin Colossal Hovering Dragon Rail-Cannons + Hyper-Reactor Core firing massive beams
      life = 1.1;
      for (const s of [-1, 1]) {
        const pod = new THREE.Group();
        pod.position.set(s * 1.02 * sc, 1.25 * sc, -0.62 * sc);
        pod.rotation.y = -s * 0.22;
        pod.rotation.x = 0.22;
        mkBox(0.28 * sc, 0.25 * sc, 1.18 * sc, mainCol, 0.9, 0, 0, 0, pod);
        mkCyl(0.095 * sc, 0.095 * sc, 1.38 * sc, 6, false, goldCol, 0.92, 0, 0.08 * sc, 0.14 * sc, pod).rotation.x = Math.PI / 2;
        mkCyl(0.09 * sc, 0.16 * sc, 2.85 * sc, 6, true, 0x7cf0ff, 0.8, 0, 0, 1.85 * sc, pod).rotation.x = Math.PI / 2;
        mkTorus(0.25 * sc, 0.036 * sc, 4, 12, whiteCol, 0.92, 0, 0, 0.65 * sc, pod);
        root.add(pod);
        subs.push({ mesh: pod, dx: s * 0.18, dy: 0, dz: -0.35, spin: 0, phase: s });
      }
      mkOct(0.38 * sc, 0, whiteCol, 0.96, 0, 0.88 * sc, 0.48 * sc, primary);
      mkTorus(0.62 * sc, 0.044 * sc, 4, 12, 0x7cf0ff, 0.9, 0, 0.88 * sc, 0.48 * sc, primary);
      addGroundSeal(0x7cf0ff, goldCol, 1.12);
      addSkyPillar(0x7cf0ff, whiteCol, 4.6, 0.62);
    } else if (ln === 9) {
      // Colossal Golden Daoist Spirit Bell slamming onto Bagua Seal + 8 Vertical Talismans + Shock Dome
      life = 1.16;
      primary.position.y = 2.85 * sc;
      mkCone(0.9 * sc, 1.48 * sc, 12, true, goldCol, 0.84, 0, 0.72 * sc, 0, primary);
      mkTorus(0.9 * sc, 0.072 * sc, 4, 16, mainCol, 0.94, 0, 0.06 * sc, 0, primary).rotation.x = Math.PI / 2;
      mkTorus(0.58 * sc, 0.048 * sc, 4, 14, whiteCol, 0.92, 0, 0.74 * sc, 0, primary).rotation.x = Math.PI / 2;
      mkOct(0.26 * sc, 0, mainCol, 0.96, 0, 1.56 * sc, 0, primary);

      secondary = new THREE.Group();
      secondary.position.y = 0.08;
      root.add(secondary);
      const dome = mkCyl(1.18 * sc, 1.45 * sc, 0.65 * sc, 8, true, goldCol, 0.56, 0, 0.32 * sc, 0, secondary);
      dome.rotation.y = Math.PI / 8;

      addGroundSeal(goldCol, mainCol, 1.18);
      addSkyPillar(goldCol, whiteCol, 5.2, 0.72);

      for (let i = 0; i < 8; i++) {
        const ang = (i / 8) * Math.PI * 2;
        const tali = mkAdd(
          diamondGeo,
          i % 2 === 0 ? goldCol : whiteCol,
          0.9,
          Math.sin(ang) * 1.12 * sc,
          0.95 * sc,
          Math.cos(ang) * 1.12 * sc,
          root,
          8,
          0.2 * sc,
          0.72 * sc,
          1
        );
        tali.rotation.y = ang;
        subs.push({ mesh: tali, dx: Math.sin(ang), dy: 0.4, dz: Math.cos(ang), spin: 2.2, phase: ang });
      }
    } else if (ln === 10) {
      // Colossal Blazing White-Tiger Astral Gauntlet & 5 Razor Claws lunging through 4 sonic flame rings
      life = 1.08;
      primary.position.set(0, 0.88 * sc, -0.65 * sc);
      mkBox(0.84 * sc, 0.42 * sc, 0.64 * sc, goldCol, 0.86, 0, 0, 0, primary);
      mkTorus(0.46 * sc, 0.05 * sc, 4, 8, whiteCol, 0.92, 0, 0, -0.32 * sc, primary);
      for (const cx of [-0.36, -0.18, 0, 0.18, 0.36]) {
        const isMid = cx === 0;
        const claw = mkCone(
          (isMid ? 0.13 : 0.1) * sc,
          (isMid ? 1.48 : 1.24) * sc,
          4,
          false,
          isMid ? whiteCol : mainCol,
          0.94,
          cx * sc,
          0.03 * sc,
          0.92 * sc,
          primary
        );
        claw.rotation.x = Math.PI / 2;
      }
      for (let i = 0; i < 4; i++) {
        const ring = mkTorus(
          (0.54 + i * 0.22) * sc,
          0.044 * sc,
          4,
          14,
          i % 2 === 0 ? mainCol : goldCol,
          0.88,
          0,
          0.88 * sc,
          (-0.2 + i * 0.45) * sc
        );
        subs.push({ mesh: ring, dx: 0, dy: 0, dz: 1.9, spin: 7.5, phase: i });
      }
      addGroundSeal(mainCol, goldCol, 1.15);
      addSkyPillar(mainCol, whiteCol, 4.6, 0.64);
    } else if (ln === 11) {
      // ln === 11: Colossal Eclipse Crescent Halo + 8 Shadow Phantom Blades converging into X-rift burst
      life = 1.1;
      primary.position.y = 1.18 * sc;
      const eclipse = mkTorus(1.18 * sc, 0.068 * sc, 4, 18, mainCol, 0.92, 0, 0, 0, primary, Math.PI * 1.5);
      eclipse.rotation.z = Math.PI * 0.25;
      const innerArc = mkTorus(0.84 * sc, 0.048 * sc, 4, 14, 0xff5ca8, 0.9, 0, 0, 0, primary, Math.PI * 1.25);
      innerArc.rotation.z = -Math.PI * 0.75;
      mkOct(0.32 * sc, 0, 0xff5ca8, 0.96, 0, 0, 0, primary);

      addGroundSeal(0xff5ca8, mainCol, 1.15);
      addSkyPillar(mainCol, 0xff5ca8, 4.8, 0.64);

      for (let i = 0; i < 8; i++) {
        const ang = (i / 8) * Math.PI * 2;
        const dag = new THREE.Group();
        dag.position.set(Math.sin(ang) * 1.38 * sc, 1.08 * sc, Math.cos(ang) * 1.38 * sc);
        dag.rotation.y = ang + Math.PI;
        dag.rotation.x = Math.PI * 0.5;
        mkBox(0.1 * sc, 0.88 * sc, 0.035 * sc, i % 2 === 0 ? mainCol : 0xff5ca8, 0.92, 0, 0, 0, dag);
        mkCone(0.095 * sc, 0.32 * sc, 4, false, whiteCol, 0.96, 0, 0.54 * sc, 0, dag);
        root.add(dag);
        subs.push({ mesh: dag, dx: -Math.sin(ang), dy: -0.24, dz: -Math.cos(ang), spin: 5.5, phase: ang });
      }
    } else {
      // ln === 12 (สายยักษ์มรกต): Twin Colossal Emerald Hulk Fists + 8 Erupting Jade Crystal Monoliths
      life = 1.2;
      const jadeCol = 0x34e86a;
      const mintCol = 0xa8ffbe;
      primary.position.y = 2.65 * sc;
      for (const s of [-1, 1]) {
        const fist = new THREE.Group();
        fist.position.set(s * 0.82 * sc, 0, 0.18 * sc);
        fist.rotation.z = s * 0.16;
        mkBox(0.68 * sc, 0.72 * sc, 0.62 * sc, jadeCol, 0.88, 0, 0, 0, fist);
        mkBox(0.46 * sc, 0.48 * sc, 0.46 * sc, mintCol, 0.94, 0, -0.02 * sc, 0, fist);
        for (let k = -1; k <= 1; k++) {
          mkBox(0.17 * sc, 0.2 * sc, 0.2 * sc, goldCol, 0.94, k * 0.19 * sc, -0.36 * sc, 0.2 * sc, fist);
        }
        mkTorus(0.36 * sc, 0.055 * sc, 4, 8, goldCol, 0.92, 0, 0.36 * sc, 0, fist).rotation.x = Math.PI / 2;
        primary.add(fist);
      }

      addGroundSeal(jadeCol, goldCol, 1.22);
      addSkyPillar(jadeCol, mintCol, 5.2, 0.76);

      for (let i = 0; i < 8; i++) {
        const ang = (i / 8) * Math.PI * 2;
        const crys = mkCone(
          0.22 * sc,
          (i % 2 === 0 ? 1.1 : 0.82) * sc,
          4,
          false,
          i % 2 === 0 ? jadeCol : goldCol,
          0.92,
          Math.sin(ang) * 1.12 * sc,
          0.42 * sc,
          Math.cos(ang) * 1.12 * sc
        );
        crys.rotation.z = -Math.sin(ang) * 0.24;
        crys.rotation.x = Math.cos(ang) * 0.24;
        subs.push({ mesh: crys, dx: Math.sin(ang), dy: 0.95, dz: Math.cos(ang), spin: 4.2, phase: ang });
      }
    }

    this.fx.push({
      m: root,
      l: life,
      t: life,
      disposeGroup: true,
      summonedWeaponFx: {
        ln,
        baseScale: sc,
        primary,
        secondary,
        halo,
        pillar,
        subs,
      },
    });
  }

  /**
   * Bespoke composite 3D signature effect for every lineage's s1 & s2 skills (13 x 2 = 26 unique visuals).
   */
  public lineageSkillSignature(
    ln: number,
    slot: 's1' | 's2',
    x: number,
    y: number,
    z: number,
    yaw: number,
    c: number,
    scale = 1
  ): void {
    if (this.fx.length >= this.maxFx + 35) return;
    const sc = Math.max(0.68, Math.min(1.42, scale));
    const root = new THREE.Group();
    root.position.set(x, y, z);
    root.rotation.y = yaw;
    this.scene.add(root);

    const core = new THREE.Group();
    root.add(core);
    const ring = new THREE.Group();
    ring.position.y = 0.08 * sc;
    root.add(ring);

    const rawSubs: {
      mesh: THREE.Object3D;
      kind: 'orbit' | 'rise' | 'drop' | 'lunge' | 'snapIn' | 'erupt';
      baseX: number;
      baseY: number;
      baseZ: number;
      rad: number;
      phase: number;
      spin: number;
      travel: number;
    }[] = [];
    const subs = rawSubs;

    const mkAdd = (
      geo: THREE.BufferGeometry,
      col: number,
      op: number,
      px = 0,
      py = 0,
      pz = 0,
      parent: THREE.Object3D = core,
      ro = 8,
      sx = 1,
      sy = 1,
      sz = 1
    ): THREE.Mesh => {
      const mat = new THREE.MeshBasicMaterial({
        color: col,
        transparent: true,
        opacity: op,
        side: THREE.DoubleSide,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      });
      mat.userData.baseOp = op;
      const m = new THREE.Mesh(geo, mat);
      m.position.set(px, py, pz);
      if (sx !== 1 || sy !== 1 || sz !== 1) m.scale.set(sx, sy, sz);
      m.renderOrder = ro;
      parent.add(m);
      return m;
    };

    const mkTorus = (
      rad: number,
      tube: number,
      col: number,
      op: number,
      py = 0,
      parent: THREE.Object3D = ring,
      arc = Math.PI * 2,
      tSeg = 22
    ) => {
      const m = mkAdd(this.getSharedTorusGeo(rad, tube, 6, tSeg, arc), col, op, 0, py, 0, parent, 7, rad, rad, rad);
      m.rotation.x = Math.PI * 0.5;
      return m;
    };

    const mkBlade = (w: number, len: number, col: number, op: number, parent: THREE.Object3D = core) =>
      mkAdd(this.getSharedBladeGeo(), col, op, 0, 0, 0, parent, 9, w, len, Math.max(0.04, w * 0.4));

    const mkDiamond = (w: number, len: number, col: number, op: number, parent: THREE.Object3D = core) =>
      mkAdd(this.getSharedDiamondGeo(), col, op, 0, 0, 0, parent, 9, w, len, Math.max(0.04, w * 0.45));

    const mkCone = (r: number, h: number, seg: number, col: number, op: number, parent: THREE.Object3D = core) =>
      mkAdd(this.getSharedConeGeo(seg, false), col, op, 0, 0, 0, parent, 8, r, h, r);

    const mkCyl = (rT: number, rB: number, h: number, seg: number, col: number, op: number, parent: THREE.Object3D = core) => {
      const { geo, radiusScale } = this.getSharedCylGeo(rT, rB, seg, false);
      return mkAdd(geo, col, op, 0, 0, 0, parent, 8, radiusScale, h, radiusScale);
    };

    const mkBox = (w: number, h: number, d: number, col: number, op: number, parent: THREE.Object3D = core) =>
      mkAdd(this.boxGeo, col, op, 0, 0, 0, parent, 8, w, h, d);

    const mkOct = (r: number, col: number, op: number, parent: THREE.Object3D = core) =>
      mkAdd(this.getSharedOctGeo(0), col, op, 0, 0, 0, parent, 9, r, r, r);

    const mkStar = (s: number, col: number, op: number, parent: THREE.Object3D = core) =>
      mkAdd(this.getCuteStarGeo(), col, op, 0, 0, 0, parent, 9, s, s, s);

    const mkPetal = (s: number, col: number, op: number, parent: THREE.Object3D = core) =>
      mkAdd(this.getCutePetalGeo(), col, op, 0, 0, 0, parent, 9, s, s, s);

    const mkHeart = (s: number, col: number, op: number, parent: THREE.Object3D = core) =>
      mkAdd(this.getCuteHeartGeo(), col, op, 0, 0, 0, parent, 9, s, s, s);

    const dur = slot === 's2' ? 0.62 : 0.48;

    if (ln === 0) {
      const col = c || 0xff5a4a;
      if (slot === 's1') {
        // ดรรชนีกระบี่ทลาย: 3 flying spirit swords piercing forward through twin golden rings
        const r1 = mkTorus(0.42 * sc, 0.032 * sc, 0xffe490, 0.85, 0.48 * sc, ring);
        r1.rotation.set(0, 0, 0);
        r1.position.z = 0.05 * sc;
        const r2 = mkTorus(0.28 * sc, 0.025 * sc, col, 0.78, 0.48 * sc, ring);
        r2.rotation.set(0, 0, 0);
        r2.position.z = 0.36 * sc;
        for (let i = 0; i < 3; i++) {
          const g = new THREE.Group();
          const ox = (i - 1) * 0.22 * sc;
          const oy = (i === 1 ? 0.56 : 0.42) * sc;
          g.position.set(ox, oy, -0.35 * sc);
          g.rotation.x = Math.PI * 0.5;
          mkBlade(0.08 * sc, 0.92 * sc, i === 1 ? 0xfff6d0 : col, 0.92, g);
          const guard = mkBox(0.22 * sc, 0.04 * sc, 0.05 * sc, 0xffd258, 0.85, g);
          guard.position.y = -0.34 * sc;
          core.add(g);
          subs.push({ mesh: g, kind: 'lunge', baseX: ox, baseY: oy, baseZ: -0.35 * sc, rad: 0, phase: i * 0.4, spin: 0, travel: (i === 1 ? 1.55 : 1.25) * sc });
        }
      } else {
        // พายุกระบี่เงาจันทร์: Crescent moon halo + 6 orbiting spirit blades rising in a vortex
        mkTorus(0.95 * sc, 0.045 * sc, 0xb8f4ff, 0.82, 0.14 * sc, ring, Math.PI * 1.65);
        mkTorus(0.68 * sc, 0.028 * sc, col, 0.7, 0.22 * sc, ring);
        for (let i = 0; i < 6; i++) {
          const ang = (i / 6) * Math.PI * 2;
          const g = new THREE.Group();
          g.position.set(Math.sin(ang) * 0.78 * sc, 0.22 * sc, Math.cos(ang) * 0.78 * sc);
          g.rotation.y = ang + Math.PI * 0.35;
          g.rotation.z = 0.25;
          mkBlade(0.085 * sc, 0.78 * sc, i % 2 === 0 ? 0xc8f8ff : col, 0.9, g);
          const st = mkStar(0.11 * sc, 0xfff6d0, 0.92, g);
          st.position.y = 0.34 * sc;
          core.add(g);
          subs.push({ mesh: g, kind: 'orbit', baseX: 0, baseY: 0.22 * sc, baseZ: 0, rad: 0.82 * sc, phase: ang, spin: 5.5, travel: 0.85 * sc });
        }
      }
    } else if (ln === 1) {
      const col = c || 0x54e888;
      if (slot === 's1') {
        // โล่ผ่าศิลา: Composite hexagonal iron-jade shield wall slamming downward
        mkTorus(0.84 * sc, 0.05 * sc, 0xffd966, 0.85, 0.04 * sc, ring, Math.PI * 2, 6);
        const sh = new THREE.Group();
        sh.position.set(0, 1.35 * sc, 0.28 * sc);
        const plate = mkCyl(0.56 * sc, 0.44 * sc, 0.1 * sc, 6, col, 0.76, sh);
        plate.rotation.x = Math.PI * 0.5;
        const rim = mkTorus(0.56 * sc, 0.045 * sc, 0xffd966, 0.92, 0, sh, Math.PI * 2, 6);
        rim.rotation.set(0, 0, 0);
        const crest = mkDiamond(0.28 * sc, 0.52 * sc, 0xfff3b0, 0.92, sh);
        crest.position.z = 0.08 * sc;
        core.add(sh);
        subs.push({ mesh: sh, kind: 'drop', baseX: 0, baseY: 1.35 * sc, baseZ: 0.28 * sc, rad: 0, phase: 0, spin: 0, travel: 0.88 * sc });
      } else {
        // ขุนเขากวาดแปดทิศ: 8 emerald rock monolith pillars erupting radially around caster
        mkTorus(1.12 * sc, 0.05 * sc, 0xffe07d, 0.84, 0.04 * sc, ring, Math.PI * 2, 8);
        mkTorus(0.72 * sc, 0.036 * sc, col, 0.72, 0.08 * sc, ring, Math.PI * 2, 8);
        for (let i = 0; i < 8; i++) {
          const ang = (i / 8) * Math.PI * 2;
          const r = 0.96 * sc;
          const pillar = mkCone(0.16 * sc, (i % 2 === 0 ? 0.92 : 0.68) * sc, 5, i % 2 === 0 ? col : 0xffe07d, 0.88, core);
          pillar.position.set(Math.sin(ang) * r, 0.05 * sc, Math.cos(ang) * r);
          pillar.rotation.set(Math.cos(ang) * 0.18, ang, -Math.sin(ang) * 0.18);
          subs.push({ mesh: pillar, kind: 'erupt', baseX: pillar.position.x, baseY: 0.05 * sc, baseZ: pillar.position.z, rad: r, phase: i * 0.18, spin: 0, travel: (i % 2 === 0 ? 0.42 : 0.28) * sc });
        }
      }
    } else if (ln === 2) {
      if (slot === 's1') {
        // ศรอัคคีเผาผลาญ: Blazing solar triangle array + 3 fiery diamond spears lunging forward
        const tri = mkTorus(0.46 * sc, 0.038 * sc, 0xffbd38, 0.86, 0.52 * sc, ring, Math.PI * 2, 3);
        tri.rotation.set(0, 0, 0);
        const ember = mkOct(0.18 * sc, 0xfff0a0, 0.92, core);
        ember.position.set(0, 0.52 * sc, 0.05 * sc);
        subs.push({ mesh: ember, kind: 'orbit', baseX: 0, baseY: 0.52 * sc, baseZ: 0.05 * sc, rad: 0.04 * sc, phase: 0, spin: 8, travel: 0.08 * sc });
        for (let i = 0; i < 3; i++) {
          const ang = (i / 3) * Math.PI * 2 + Math.PI * 0.5;
          const sp = new THREE.Group();
          const ox = Math.cos(ang) * 0.34 * sc;
          const oy = 0.52 * sc + Math.sin(ang) * 0.28 * sc;
          sp.position.set(ox, oy, -0.15 * sc);
          sp.rotation.x = Math.PI * 0.5;
          mkDiamond(0.13 * sc, 0.72 * sc, i === 0 ? 0xfff0a0 : 0xff6b2e, 0.92, sp);
          core.add(sp);
          subs.push({ mesh: sp, kind: 'lunge', baseX: ox, baseY: oy, baseZ: -0.15 * sc, rad: 0, phase: i * 0.35, spin: 0, travel: 1.4 * sc });
        }
      } else {
        // สายฟ้าเบญจธาตุ: 5-element orbiting prism halo dropping 5 sky bolts onto target
        const elemCols = [0xff5a38, 0x48e0ff, 0x54e888, 0xffd23a, 0xc874ff];
        mkTorus(0.92 * sc, 0.036 * sc, 0x58e8ff, 0.85, 1.55 * sc, ring, Math.PI * 2, 5);
        mkTorus(0.86 * sc, 0.042 * sc, 0xfff0a0, 0.72, 0.05 * sc, ring, Math.PI * 2, 5);
        for (let i = 0; i < 5; i++) {
          const ang = (i / 5) * Math.PI * 2;
          const g = new THREE.Group();
          const px = Math.sin(ang) * 0.72 * sc;
          const pz = Math.cos(ang) * 0.72 * sc;
          g.position.set(px, 1.85 * sc, pz);
          mkCyl(0.04 * sc, 0.095 * sc, 1.5 * sc, 5, elemCols[i], 0.86, g);
          const gem = mkOct(0.16 * sc, elemCols[i], 0.95, g);
          gem.position.y = 0.75 * sc;
          core.add(g);
          subs.push({ mesh: g, kind: 'drop', baseX: px, baseY: 1.85 * sc, baseZ: pz, rad: 0, phase: i * 0.25, spin: 6, travel: 1.25 * sc });
        }
      }
    } else if (ln === 3) {
      if (slot === 's1') {
        // ปราณหยกบริสุทธิ์: Blooming 6-petal jade lotus rising beneath caster with hearts
        mkTorus(0.94 * sc, 0.034 * sc, 0xffe490, 0.78, 0.06 * sc, ring);
        for (let i = 0; i < 6; i++) {
          const ang = (i / 6) * Math.PI * 2;
          const p = mkPetal(0.36 * sc, i % 2 === 0 ? 0x68ffb8 : 0xff94d2, 0.86, core);
          p.position.set(Math.sin(ang) * 0.52 * sc, 0.14 * sc, Math.cos(ang) * 0.52 * sc);
          p.rotation.set(-Math.PI * 0.34, ang, 0);
          subs.push({ mesh: p, kind: 'rise', baseX: p.position.x, baseY: 0.14 * sc, baseZ: p.position.z, rad: 0.52 * sc, phase: ang, spin: 1.2, travel: 0.62 * sc });
        }
        const h1 = mkHeart(0.22 * sc, 0xff94d2, 0.92, core);
        h1.position.set(0, 0.45 * sc, 0);
        subs.push({ mesh: h1, kind: 'rise', baseX: 0, baseY: 0.45 * sc, baseZ: 0, rad: 0, phase: 0, spin: 2.5, travel: 0.75 * sc });
      } else {
        // หมอกบุปผากดข่ม: Floating pink-jade blossom canopy + swirling lotus petals
        mkTorus(1.06 * sc, 0.04 * sc, 0xff94d2, 0.76, 0.88 * sc, ring);
        mkTorus(0.76 * sc, 0.03 * sc, 0x68ffb8, 0.7, 0.12 * sc, ring);
        for (let i = 0; i < 8; i++) {
          const ang = (i / 8) * Math.PI * 2;
          const pt = i % 3 === 0 ? mkHeart(0.16 * sc, 0xffb8e4, 0.88, core) : mkPetal(0.28 * sc, i % 2 === 0 ? 0xff94d2 : 0x7effbe, 0.86, core);
          pt.position.set(Math.sin(ang) * 0.72 * sc, 0.25 * sc, Math.cos(ang) * 0.72 * sc);
          core.add(pt);
          subs.push({ mesh: pt, kind: 'orbit', baseX: 0, baseY: 0.25 * sc, baseZ: 0, rad: 0.78 * sc, phase: ang, spin: 2.8, travel: 0.72 * sc });
        }
      }
    } else if (ln === 4) {
      if (slot === 's1') {
        // ศรกลคู่พิฆาต: Twin rotating golden runic targeting rings + twin spirit arrow lances
        for (const rOff of [0.12, 0.56]) {
          const rt = mkTorus((rOff === 0.12 ? 0.48 : 0.34) * sc, 0.028 * sc, rOff === 0.12 ? 0xffcf48 : 0x6ceeff, 0.88, 0.52 * sc, ring, Math.PI * 2, 6);
          rt.rotation.set(0, 0, 0);
          rt.position.z = rOff * sc;
        }
        for (const ox of [-0.22 * sc, 0.22 * sc]) {
          const ar = new THREE.Group();
          ar.position.set(ox, 0.52 * sc, -0.2 * sc);
          ar.rotation.x = Math.PI * 0.5;
          mkCyl(0.02 * sc, 0.032 * sc, 0.72 * sc, 6, 0xffe066, 0.9, ar);
          const tip = mkCone(0.08 * sc, 0.24 * sc, 4, 0x6ceeff, 0.95, ar);
          tip.position.y = 0.42 * sc;
          core.add(ar);
          subs.push({ mesh: ar, kind: 'lunge', baseX: ox, baseY: 0.52 * sc, baseZ: -0.2 * sc, rad: 0, phase: ox > 0 ? 0.2 : 0, spin: 0, travel: 1.45 * sc });
        }
      } else {
        // ค่ายกลพายุฝนศร: Overhead golden sky-array raining 7 angled luminous arrows downward
        mkTorus(1.02 * sc, 0.038 * sc, 0xffcf48, 0.88, 1.9 * sc, ring, Math.PI * 2, 8);
        mkTorus(0.65 * sc, 0.026 * sc, 0x6ceeff, 0.78, 1.9 * sc, ring, Math.PI * 2, 6);
        for (let i = 0; i < 7; i++) {
          const ang = (i / 7) * Math.PI * 2;
          const r = (i === 0 ? 0 : 0.62) * sc;
          const ar = new THREE.Group();
          const px = Math.sin(ang) * r;
          const pz = Math.cos(ang) * r;
          ar.position.set(px, 2.05 * sc, pz);
          ar.rotation.x = Math.PI;
          mkCyl(0.022 * sc, 0.034 * sc, 0.64 * sc, 5, 0xffcf48, 0.9, ar);
          const tip = mkCone(0.075 * sc, 0.2 * sc, 4, i % 2 === 0 ? 0x6ceeff : 0xfff3b0, 0.95, ar);
          tip.position.y = 0.36 * sc;
          core.add(ar);
          subs.push({ mesh: ar, kind: 'drop', baseX: px, baseY: 2.05 * sc, baseZ: pz, rad: 0, phase: i * 0.14, spin: 0, travel: 1.68 * sc });
        }
      }
    } else if (ln === 5) {
      const col = c || 0xd88838;
      if (slot === 's1') {
        // กระสุนสนิมทะลวงศึก: Spinning cogwheel muzzle ring + heavy brass armor-piercing drill cone
        const gear = new THREE.Group();
        gear.position.set(0, 0.52 * sc, 0.08 * sc);
        const rim = mkTorus(0.4 * sc, 0.045 * sc, col, 0.9, 0, gear, Math.PI * 2, 12);
        rim.rotation.set(0, 0, 0);
        for (let i = 0; i < 8; i++) {
          const a = (i / 8) * Math.PI * 2;
          const tooth = mkBox(0.1 * sc, 0.12 * sc, 0.06 * sc, 0xffb444, 0.88, gear);
          tooth.position.set(Math.cos(a) * 0.45 * sc, Math.sin(a) * 0.45 * sc, 0);
          tooth.rotation.z = a;
        }
        ring.add(gear);
        const drill = new THREE.Group();
        drill.position.set(0, 0.52 * sc, -0.1 * sc);
        drill.rotation.x = Math.PI * 0.5;
        mkCone(0.18 * sc, 0.68 * sc, 6, 0xffb444, 0.94, drill);
        const back = mkCyl(0.18 * sc, 0.14 * sc, 0.28 * sc, 6, col, 0.88, drill);
        back.position.y = -0.36 * sc;
        core.add(drill);
        subs.push({ mesh: drill, kind: 'lunge', baseX: 0, baseY: 0.52 * sc, baseZ: -0.1 * sc, rad: 0, phase: 0, spin: 12, travel: 1.42 * sc });
      } else {
        // ป้อมหุ่นกลซ่อมบำรุง: Floating clockwork hex-gear halo + 3 orbiting repair drone cores
        mkTorus(0.9 * sc, 0.04 * sc, 0x58e2c4, 0.85, 0.12 * sc, ring, Math.PI * 2, 6);
        mkTorus(0.62 * sc, 0.028 * sc, 0xffb444, 0.78, 0.85 * sc, ring, Math.PI * 2, 6);
        for (let i = 0; i < 3; i++) {
          const ang = (i / 3) * Math.PI * 2;
          const bot = new THREE.Group();
          bot.position.set(Math.sin(ang) * 0.72 * sc, 0.62 * sc, Math.cos(ang) * 0.72 * sc);
          mkOct(0.15 * sc, 0x58e2c4, 0.94, bot);
          const haloB = mkTorus(0.22 * sc, 0.024 * sc, 0xffb444, 0.86, 0, bot, Math.PI * 2, 8);
          haloB.rotation.x = Math.PI * 0.5;
          core.add(bot);
          subs.push({ mesh: bot, kind: 'orbit', baseX: 0, baseY: 0.62 * sc, baseZ: 0, rad: 0.76 * sc, phase: ang, spin: 4.5, travel: 0.28 * sc });
        }
      }
    } else if (ln === 6) {
      const col = c || 0xd44030;
      if (slot === 's1') {
        // สะบั้นปฐพี: Towering molten-gold fissure crest blade tearing through ground + magma shards
        mkBox(0.16 * sc, 0.06 * sc, 1.85 * sc, 0xffb848, 0.88, ring);
        const crest = mkBlade(0.42 * sc, 1.35 * sc, 0xffb848, 0.9, core);
        crest.position.set(0, 0.08 * sc, 0.25 * sc);
        subs.push({ mesh: crest, kind: 'erupt', baseX: 0, baseY: 0.08 * sc, baseZ: 0.25 * sc, rad: 0, phase: 0, spin: 0, travel: 0.52 * sc });
        for (let i = 0; i < 4; i++) {
          const side = i % 2 === 0 ? -1 : 1;
          const pz = (i < 2 ? -0.1 : 0.45) * sc;
          const shard = mkCone(0.14 * sc, 0.72 * sc, 4, i < 2 ? col : 0xffb848, 0.88, core);
          shard.position.set(side * 0.28 * sc, 0.05 * sc, pz);
          shard.rotation.z = -side * 0.28;
          subs.push({ mesh: shard, kind: 'erupt', baseX: shard.position.x, baseY: 0.05 * sc, baseZ: pz, rad: 0, phase: i * 0.14, spin: 0, travel: 0.4 * sc });
        }
      } else {
        // พายุควงดาบมังกร: Dual sweeping crimson-gold dragon-fang greatsword arcs spinning upward
        mkTorus(1.12 * sc, 0.05 * sc, col, 0.82, 0.12 * sc, ring);
        for (let i = 0; i < 2; i++) {
          const ang = i * Math.PI;
          const sw = new THREE.Group();
          sw.position.set(Math.sin(ang) * 0.76 * sc, 0.34 * sc, Math.cos(ang) * 0.76 * sc);
          sw.rotation.set(0, ang, Math.PI * 0.36);
          mkBlade(0.24 * sc, 1.32 * sc, i === 0 ? 0xffb848 : col, 0.92, sw);
          const star = mkStar(0.18 * sc, 0xfff3b0, 0.9, sw);
          star.position.y = 0.52 * sc;
          core.add(sw);
          subs.push({ mesh: sw, kind: 'orbit', baseX: 0, baseY: 0.34 * sc, baseZ: 0, rad: 0.84 * sc, phase: ang, spin: 8.5, travel: 0.62 * sc });
        }
      }
    } else if (ln === 7) {
      const col = c || 0x40b8e8;
      if (slot === 's1') {
        // ทวนเจ็ดดารา: 7-star cyan constellation arc firing 7 sharp lance tips forward
        mkTorus(0.54 * sc, 0.025 * sc, 0xa8f0ff, 0.76, 0.54 * sc, ring, Math.PI * 1.15);
        for (let i = 0; i < 7; i++) {
          const u = (i - 3) / 3;
          const ox = u * 0.52 * sc;
          const oy = (0.62 - Math.abs(u) * 0.22) * sc;
          const oz = (-Math.abs(u) * 0.28) * sc;
          const sp = new THREE.Group();
          sp.position.set(ox, oy, oz);
          sp.rotation.x = Math.PI * 0.5;
          mkDiamond(0.085 * sc, 0.68 * sc, i === 3 ? 0xffffff : i % 2 === 0 ? col : 0xa8f0ff, 0.92, sp);
          const st = mkStar(0.11 * sc, 0xe8fbff, 0.9, sp);
          st.position.y = -0.25 * sc;
          core.add(sp);
          subs.push({ mesh: sp, kind: 'lunge', baseX: ox, baseY: oy, baseZ: oz, rad: 0, phase: Math.abs(u) * 0.22, spin: 0, travel: 1.5 * sc });
        }
      } else {
        // ค่ายทวนแปดทิศ: 8 azure spirit spears bursting upright in a symmetrical phalanx ring
        mkTorus(1.06 * sc, 0.04 * sc, col, 0.84, 0.08 * sc, ring, Math.PI * 2, 8);
        for (let i = 0; i < 8; i++) {
          const ang = (i / 8) * Math.PI * 2;
          const r = 0.88 * sc;
          const sp = new THREE.Group();
          sp.position.set(Math.sin(ang) * r, 0.1 * sc, Math.cos(ang) * r);
          sp.rotation.set(Math.cos(ang) * 0.16, ang, -Math.sin(ang) * 0.16);
          mkCyl(0.02 * sc, 0.028 * sc, 1.05 * sc, 5, 0xa8f0ff, 0.82, sp);
          const head = mkDiamond(0.13 * sc, 0.42 * sc, i % 2 === 0 ? col : 0xffffff, 0.94, sp);
          head.position.y = 0.58 * sc;
          core.add(sp);
          subs.push({ mesh: sp, kind: 'erupt', baseX: sp.position.x, baseY: 0.1 * sc, baseZ: sp.position.z, rad: r, phase: i * 0.1, spin: 0, travel: 0.48 * sc });
        }
      }
    } else if (ln === 8) {
      const col = c || 0x4ad0ff;
      if (slot === 's1') {
        // ยิงรัวเจาะเกราะ: Staggered twin muzzle rings + 4 high-speed brass rail streaks
        for (let i = 0; i < 2; i++) {
          const mz = mkTorus((0.28 + i * 0.14) * sc, 0.028 * sc, i === 0 ? 0xffe066 : col, 0.88, 0.52 * sc, ring);
          mz.rotation.set(0, 0, 0);
          mz.position.z = (0.1 + i * 0.34) * sc;
        }
        for (let i = 0; i < 4; i++) {
          const ox = ((i % 2 === 0 ? -1 : 1) * (0.14 + (i > 1 ? 0.08 : 0))) * sc;
          const oy = (0.48 + (i > 1 ? 0.12 : -0.04)) * sc;
          const tracer = mkCyl(0.022 * sc, 0.045 * sc, 0.85 * sc, 5, i % 2 === 0 ? 0xffe066 : col, 0.92, core);
          tracer.position.set(ox, oy, -0.15 * sc);
          tracer.rotation.x = Math.PI * 0.5;
          subs.push({ mesh: tracer, kind: 'lunge', baseX: ox, baseY: oy, baseZ: -0.15 * sc, rad: 0, phase: i * 0.18, spin: 0, travel: 1.7 * sc });
        }
      } else {
        // ห่ากระสุนพิฆาต: Overhead crescent barrage fan dropping 6 glowing shells downward
        mkTorus(0.98 * sc, 0.036 * sc, 0xffe066, 0.84, 0.08 * sc, ring);
        for (let i = 0; i < 6; i++) {
          const u = (i - 2.5) / 2.5;
          const px = u * 0.82 * sc;
          const pz = -Math.abs(u) * 0.32 * sc;
          const sh = new THREE.Group();
          sh.position.set(px, 1.9 * sc, pz);
          sh.rotation.x = Math.PI;
          mkCone(0.085 * sc, 0.48 * sc, 6, i % 2 === 0 ? col : 0xffe066, 0.94, sh);
          core.add(sh);
          subs.push({ mesh: sh, kind: 'drop', baseX: px, baseY: 1.9 * sc, baseZ: pz, rad: 0, phase: i * 0.14, spin: 0, travel: 1.56 * sc });
        }
      }
    } else if (ln === 9) {
      const col = c || 0xd8a8ff;
      if (slot === 's1') {
        // ยันต์ผนึกวิญญาณ: 4 golden-violet talisman plates orbiting & snapping inward
        mkTorus(0.84 * sc, 0.032 * sc, 0xffe07d, 0.82, 0.1 * sc, ring, Math.PI * 2, 8);
        for (let i = 0; i < 4; i++) {
          const ang = (i / 4) * Math.PI * 2;
          const tl = new THREE.Group();
          tl.position.set(Math.sin(ang) * 0.92 * sc, 0.56 * sc, Math.cos(ang) * 0.92 * sc);
          tl.rotation.y = ang;
          mkBox(0.24 * sc, 0.46 * sc, 0.03 * sc, i % 2 === 0 ? 0xffe07d : col, 0.9, tl);
          const rune = mkStar(0.13 * sc, 0xffffff, 0.9, tl);
          rune.position.z = 0.03 * sc;
          core.add(tl);
          subs.push({ mesh: tl, kind: 'snapIn', baseX: 0, baseY: 0.56 * sc, baseZ: 0, rad: 0.96 * sc, phase: ang, spin: 2.2, travel: 0.68 * sc });
        }
      } else {
        // มณฑลระฆังแปดทิศ: Translucent golden Daoist bell descending softly with octagonal rune ring
        mkTorus(1.06 * sc, 0.044 * sc, 0xffe07d, 0.86, 0.08 * sc, ring, Math.PI * 2, 8);
        mkTorus(0.76 * sc, 0.03 * sc, col, 0.76, 0.14 * sc, ring, Math.PI * 2, 8);
        const bell = new THREE.Group();
        bell.position.set(0, 1.85 * sc, 0);
        mkCyl(0.32 * sc, 0.62 * sc, 0.96 * sc, 8, 0xffe07d, 0.54, bell);
        const crown = mkTorus(0.62 * sc, 0.04 * sc, col, 0.9, -0.44 * sc, bell, Math.PI * 2, 8);
        crown.rotation.x = Math.PI * 0.5;
        const finial = mkOct(0.18 * sc, 0xfff3b0, 0.92, bell);
        finial.position.y = 0.56 * sc;
        core.add(bell);
        subs.push({ mesh: bell, kind: 'drop', baseX: 0, baseY: 1.85 * sc, baseZ: 0, rad: 0, phase: 0, spin: 2.2, travel: 1.24 * sc });
      }
    } else if (ln === 10) {
      const col = c || 0xff9838;
      if (slot === 's1') {
        // หมัดปราณทลายหิน: Giant sculpted golden dragon-fist gauntlet lunging forward
        const sr = mkTorus(0.48 * sc, 0.04 * sc, 0xffe07d, 0.88, 0.5 * sc, ring);
        sr.rotation.set(0, 0, 0);
        const fist = new THREE.Group();
        fist.position.set(0, 0.5 * sc, -0.1 * sc);
        mkBox(0.38 * sc, 0.34 * sc, 0.44 * sc, col, 0.88, fist);
        const knk = mkBox(0.4 * sc, 0.16 * sc, 0.14 * sc, 0xffe07d, 0.95, fist);
        knk.position.set(0, 0.08 * sc, 0.22 * sc);
        const wrist = mkTorus(0.24 * sc, 0.04 * sc, 0xfff3b0, 0.86, 0, fist);
        wrist.position.z = -0.22 * sc;
        core.add(fist);
        subs.push({ mesh: fist, kind: 'lunge', baseX: 0, baseY: 0.5 * sc, baseZ: -0.1 * sc, rad: 0, phase: 0, spin: 0, travel: 1.38 * sc });
      } else {
        // พายุหมัดพยัคฆ์คำราม: 6 staggered tiger-amber fist shock-cones hammering around target
        mkTorus(0.98 * sc, 0.042 * sc, 0xffe07d, 0.85, 0.1 * sc, ring);
        for (let i = 0; i < 6; i++) {
          const ang = (i / 6) * Math.PI * 2;
          const r = 0.72 * sc;
          const grp = new THREE.Group();
          grp.position.set(Math.sin(ang) * r, 0.5 * sc, Math.cos(ang) * r);
          grp.rotation.y = ang;
          const cone = mkCone(0.22 * sc, 0.68 * sc, 5, i % 2 === 0 ? col : 0xffe07d, 0.86, grp);
          cone.rotation.x = -Math.PI * 0.5;
          core.add(grp);
          subs.push({ mesh: grp, kind: 'snapIn', baseX: 0, baseY: 0.5 * sc, baseZ: 0, rad: r, phase: ang, spin: 0, travel: 0.42 * sc });
        }
      }
    } else if (ln === 11) {
      const col = c || 0xb058ff;
      if (slot === 's1') {
        // มีดเงาปลิดชีพ: Twin intersecting violet-rose X-execution crescents
        for (const tilt of [Math.PI * 0.25, -Math.PI * 0.25]) {
          const xBlade = mkBlade(0.18 * sc, 1.48 * sc, tilt > 0 ? 0xff5ca8 : col, 0.92, core);
          xBlade.position.set(0, 0.58 * sc, 0.18 * sc);
          xBlade.rotation.z = tilt;
          subs.push({ mesh: xBlade, kind: 'erupt', baseX: 0, baseY: 0.58 * sc, baseZ: 0.18 * sc, rad: 0, phase: tilt > 0 ? 0 : 0.15, spin: 0, travel: 0.12 * sc });
        }
        const pt = mkPetal(0.26 * sc, 0xff80c8, 0.88, core);
        pt.position.set(0, 0.58 * sc, 0.22 * sc);
        subs.push({ mesh: pt, kind: 'rise', baseX: 0, baseY: 0.58 * sc, baseZ: 0.22 * sc, rad: 0, phase: 0, spin: 7, travel: 0.65 * sc });
      } else {
        // พายุจันทร์เสี้ยวราตรี: Spinning violet eclipse moon ring + 5 dark-pink crescent blades slicing inward
        mkTorus(0.94 * sc, 0.044 * sc, col, 0.86, 0.58 * sc, ring, Math.PI * 1.7);
        for (let i = 0; i < 5; i++) {
          const ang = (i / 5) * Math.PI * 2;
          const bl = mkBlade(0.14 * sc, 0.78 * sc, i % 2 === 0 ? 0xff5ca8 : col, 0.92, core);
          bl.position.set(Math.sin(ang) * 0.98 * sc, 0.58 * sc, Math.cos(ang) * 0.98 * sc);
          bl.rotation.set(Math.PI * 0.5, ang, 0.3);
          subs.push({ mesh: bl, kind: 'snapIn', baseX: 0, baseY: 0.58 * sc, baseZ: 0, rad: 1.02 * sc, phase: ang, spin: 4.5, travel: 0.78 * sc });
        }
      }
    } else if (ln === 12) {
      const col = c || 0x22d86e;
      if (slot === 's1') {
        // หมัดยักษ์ปฐพี: Massive emerald crystal fist rising & slamming forward + jade debris
        mkTorus(0.68 * sc, 0.046 * sc, 0xffdf6a, 0.86, 0.08 * sc, ring);
        const fist = new THREE.Group();
        fist.position.set(0, 0.56 * sc, -0.05 * sc);
        mkBox(0.52 * sc, 0.44 * sc, 0.54 * sc, col, 0.88, fist);
        const cr1 = mkOct(0.2 * sc, 0x7effaa, 0.94, fist);
        cr1.position.set(-0.14 * sc, 0.14 * sc, 0.28 * sc);
        const cr2 = mkOct(0.18 * sc, 0xffdf6a, 0.94, fist);
        cr2.position.set(0.14 * sc, 0.12 * sc, 0.28 * sc);
        core.add(fist);
        subs.push({ mesh: fist, kind: 'lunge', baseX: 0, baseY: 0.56 * sc, baseZ: -0.05 * sc, rad: 0, phase: 0, spin: 0, travel: 1.42 * sc });
      } else {
        // กระโดดทุบแผ่นดินไหว: Triple concentric emerald tectonic rings + 6 jagged jade quake spikes
        mkTorus(1.32 * sc, 0.056 * sc, col, 0.84, 0.05 * sc, ring);
        mkTorus(0.92 * sc, 0.046 * sc, 0xffdf6a, 0.86, 0.09 * sc, ring);
        mkTorus(0.54 * sc, 0.038 * sc, 0x7effaa, 0.9, 0.13 * sc, ring);
        for (let i = 0; i < 6; i++) {
          const ang = (i / 6) * Math.PI * 2;
          const r = 0.84 * sc;
          const sp = mkCone(0.22 * sc, (i % 2 === 0 ? 1.05 : 0.78) * sc, 5, i % 2 === 0 ? col : 0x7effaa, 0.9, core);
          sp.position.set(Math.sin(ang) * r, 0.04 * sc, Math.cos(ang) * r);
          sp.rotation.set(Math.cos(ang) * 0.24, ang, -Math.sin(ang) * 0.24);
          subs.push({ mesh: sp, kind: 'erupt', baseX: sp.position.x, baseY: 0.04 * sc, baseZ: sp.position.z, rad: r, phase: i * 0.12, spin: 0, travel: 0.46 * sc });
        }
      }
    }

    const spinRing =
      !(
        (slot === 's1' && (ln === 0 || ln === 2 || ln === 4 || ln === 5 || ln === 6 || ln === 7 || ln === 8 || ln === 10 || ln === 11)) ||
        (slot === 's2' && ln === 11)
      );
    const finalizedSubs = subs.map((s) => ({
      ...s,
      bsx: s.mesh.scale.x,
      bsy: s.mesh.scale.y,
      bsz: s.mesh.scale.z,
    }));

    this.fx.push({
      m: root,
      t: dur,
      l: dur,
      disposeGroup: true,
      skillSigFx: {
        ln,
        slot,
        baseScale: sc,
        spinRing,
        core,
        ring,
        subs: finalizedSubs,
      },
    });
  }

  /**
   * Cute bouncy star/heart/petal/bubble sparkle pop for skills, combos & buffs ("เท่ๆ น่ารัก").
   */
  public cuteStarPop(
    x: number,
    y: number,
    z: number,
    c: number,
    scale = 1,
    count = 6,
    style: 'star' | 'heart' | 'petal' | 'spark' | 'bubble' | 'note' = 'star'
  ): void {
    const sc = Math.max(0.65, Math.min(1.6, scale));
    const cap = Math.min(count, 10);
    if (cap >= 5 && this.fx.length < this.maxFx + 10) {
      const ringTint = style === 'heart' || style === 'petal' ? 0xffe4f4 : style === 'bubble' ? 0xd8ffea : 0xfff6d0;
      this.softRing(x, y + 0.16 * sc, z, ringTint, 0.08 * sc, 1.55 * sc, 0.18, 0.62, -Math.PI * 0.5, rnd(0, Math.PI), 0.84);
    }
    const starGeo = this.getCuteStarGeo();
    const heartGeo = this.getCuteHeartGeo();
    const petalGeo = this.getCutePetalGeo();
    for (let i = 0; i < cap && this.ps.length < this.maxParticles; i++) {
      const ang = (i / Math.max(1, cap)) * Math.PI * 2 + rnd(-0.28, 0.28);
      const spd = (style === 'petal' ? rnd(0.55, 1.4) : style === 'heart' ? rnd(0.45, 1.15) : rnd(0.85, 2.05)) * sc;
      const sz = (style === 'bubble' ? rnd(0.036, 0.062) : rnd(0.045, 0.078)) * sc;
      const isAlt = i % 2 === 1;
      let geo: THREE.BufferGeometry;
      let sx = sz;
      let sy = sz;
      let szz = sz;
      let grav = 2.0;
      let vy = rnd(1.4, 3.0) * sc;
      let col = isAlt ? 0xfff8dc : c;
      let spin = 7;

      if (style === 'heart') {
        geo = isAlt ? starGeo : heartGeo;
        col = isAlt ? 0xffe6f4 : c;
        sx = isAlt ? sz * 0.85 : sz * 1.12;
        sy = isAlt ? sz * 0.85 : sz * 1.12;
        szz = sz * 0.6;
        grav = -0.6;
        vy = rnd(1.25, 2.25) * sc;
        spin = isAlt ? 9 : 4;
      } else if (style === 'petal') {
        geo = isAlt ? this.sphGeo : petalGeo;
        col = isAlt ? 0xfff0fa : c;
        sx = isAlt ? sz * 0.48 : sz * 1.05;
        sy = isAlt ? sz * 0.48 : sz * 1.2;
        szz = isAlt ? sz * 0.48 : sz * 0.6;
        grav = 0.65;
        vy = rnd(1.0, 2.1) * sc;
        spin = isAlt ? 3 : 8;
      } else if (style === 'spark') {
        geo = isAlt ? this.octGeo : starGeo;
        col = isAlt ? 0xfffbe0 : c;
        sx = isAlt ? sz * 0.36 : sz * 1.05;
        sy = isAlt ? sz * 0.92 : sz * 1.05;
        szz = isAlt ? sz * 0.36 : sz * 0.6;
        grav = 3.2;
        vy = rnd(1.5, 3.2) * sc;
        spin = 13;
      } else if (style === 'bubble') {
        geo = isAlt ? starGeo : this.sphGeo;
        col = isAlt ? 0xfff49a : c;
        sx = isAlt ? sz * 0.95 : sz * 1.05;
        sy = sx;
        szz = isAlt ? sz * 0.6 : sx;
        grav = isAlt ? 1.8 : -0.8;
        vy = rnd(1.3, 2.6) * sc;
        spin = isAlt ? 10 : 3;
      } else if (style === 'note') {
        geo = isAlt ? this.sphGeo : starGeo;
        col = isAlt ? 0xffe488 : c;
        sx = isAlt ? sz * 0.56 : sz * 1.08;
        sy = sx;
        szz = sz * 0.6;
        grav = 0.4;
        vy = rnd(1.5, 2.7) * sc;
        spin = 9;
      } else {
        geo = isAlt ? this.sphGeo : starGeo;
        col = isAlt ? 0xfff8dc : c;
        sx = isAlt ? sz * 0.52 : sz * 1.15;
        sy = sx;
        szz = isAlt ? sz * 0.52 : sz * 0.6;
        grav = 1.9;
        spin = isAlt ? 4 : 11;
      }

      this.spawnParticle(
        geo,
        x + Math.sin(ang) * 0.14 * sc,
        y + rnd(0.18, 0.52) * sc,
        z + Math.cos(ang) * 0.14 * sc,
        col,
        c,
        sx,
        sy,
        szz,
        Math.sin(ang) * spd,
        vy,
        Math.cos(ang) * spd,
        style === 'petal' || style === 'heart' ? rnd(0.36, 0.56) : rnd(0.28, 0.46),
        { opacity: 0.94, grav, drag: style === 'petal' ? 2.4 : 3.4, spin, floor: y + 0.02 }
      );
    }
  }

  /**
   * Dedicated cute graphic VFX for status procs, debuffs, counters, mark detonation & Hulk transformation.
   */
  public statusProcFx(
    kind: 'poison' | 'burn' | 'bleed' | 'armorBreak' | 'vuln' | 'weaken' | 'counter' | 'detonate' | 'hulkTransform',
    x: number,
    y: number,
    z: number,
    scale = 1
  ): void {
    const sc = Math.max(0.65, Math.min(1.8, scale));
    if (kind === 'poison') {
      if (this.fx.length < this.maxFx + 10) this.wave(x, z, 0xa866ff, 0.52 * sc, y + 0.04);
      for (let i = 0; i < 4 && this.ps.length < this.maxParticles; i++) {
        const ang = rnd(0, Math.PI * 2);
        const r = rnd(0.08, 0.28) * sc;
        const sz = rnd(0.032, 0.056) * sc;
        this.spawnParticle(
          this.sphGeo,
          x + Math.sin(ang) * r,
          y + rnd(0.18, 0.42),
          z + Math.cos(ang) * r,
          i % 2 === 0 ? 0xb874ff : 0x62f29c,
          0x8c3dff,
          sz,
          sz,
          sz,
          rnd(-0.25, 0.25),
          rnd(1.1, 1.8) * sc,
          rnd(-0.25, 0.25),
          rnd(0.32, 0.52),
          { opacity: 0.88, grav: -1.4, drag: 2.2, spin: 4 }
        );
      }
      return;
    }
    if (kind === 'burn') {
      if (this.fx.length < this.maxFx + 10) this.wave(x, z, 0xff8a38, 0.52 * sc, y + 0.04);
      for (let i = 0; i < 4 && this.ps.length < this.maxParticles; i++) {
        const ang = rnd(0, Math.PI * 2);
        const sz = rnd(0.028, 0.048) * sc;
        this.spawnParticle(
          this.octGeo,
          x + Math.sin(ang) * 0.16 * sc,
          y + rnd(0.14, 0.36),
          z + Math.cos(ang) * 0.16 * sc,
          i % 2 === 0 ? 0xff9a3c : 0xffe46b,
          0xff6818,
          sz * 0.85,
          sz * 1.45,
          sz * 0.85,
          Math.sin(ang) * 0.4,
          rnd(1.4, 2.3) * sc,
          Math.cos(ang) * 0.4,
          rnd(0.28, 0.46),
          { opacity: 0.92, grav: -1.6, drag: 2.4, spin: 9 }
        );
      }
      return;
    }
    if (kind === 'bleed') {
      if (this.fx.length < this.maxFx + 10) this.flash(x, y + 0.38, z, 0xff4668, 0.46 * sc, 0.14);
      for (let i = 0; i < 4 && this.ps.length < this.maxParticles; i++) {
        const ang = rnd(0, Math.PI * 2);
        const sz = rnd(0.026, 0.042) * sc;
        this.spawnParticle(
          this.octGeo,
          x + Math.sin(ang) * 0.14 * sc,
          y + 0.36 * sc,
          z + Math.cos(ang) * 0.14 * sc,
          i % 2 === 0 ? 0xff3b5c : 0xffa8b8,
          0xd81b44,
          sz,
          sz * 1.25,
          sz,
          Math.sin(ang) * rnd(0.9, 1.6),
          rnd(1.2, 2.0),
          Math.cos(ang) * rnd(0.9, 1.6),
          rnd(0.24, 0.38),
          { opacity: 0.94, grav: 7.5, drag: 2.8, spin: 10, floor: y + 0.02 }
        );
      }
      return;
    }
    if (kind === 'armorBreak') {
      this.wave(x, z, 0xffcc44, 0.72 * sc, y + 0.05);
      this.cuteStarPop(x, y + 0.25, z, 0xffd24a, 0.95 * sc, 6, 'spark');
      return;
    }
    if (kind === 'vuln') {
      this.wave(x, z, 0xff62b8, 0.72 * sc, y + 0.05);
      this.cuteStarPop(x, y + 0.35, z, 0xff78c8, 0.9 * sc, 5, 'heart');
      return;
    }
    if (kind === 'weaken') {
      this.wave(x, z, 0x9e8cff, 0.68 * sc, y + 0.05);
      this.cuteStarPop(x, y + 0.28, z, 0xb8a8ff, 0.85 * sc, 5, 'petal');
      return;
    }
    if (kind === 'counter') {
      this.wave(x, z, 0x62f2ff, 0.82 * sc, y + 0.06);
      this.guardDeflectCross(x, y + 0.42, z, 0x64f4ff, rnd(0, Math.PI));
      this.cuteStarPop(x, y + 0.38, z, 0xffe47a, 1.05 * sc, 6, 'spark');
      return;
    }
    if (kind === 'detonate') {
      this.wave(x, z, 0xff58a8, 1.05 * sc, y + 0.06);
      this.wave(x, z, 0xb866ff, 0.74 * sc, y + 0.09);
      this.flash(x, y + 0.42, z, 0xfff0fa, 0.88 * sc, 0.16);
      this.cuteStarPop(x, y + 0.4, z, 0xff66ba, 1.25 * sc, 8, 'petal');
      return;
    }
    // 'hulkTransform': Giant cute emerald Hulk power-up burst!
    this.wave(x, z, 0x34e86a, 1.38 * sc, y + 0.05);
    this.wave(x, z, 0xffe066, 0.96 * sc, y + 0.08);
    this.skillBurst(x, y, z, 0x34e86a, 1.32 * sc, 0, true);
    this.cuteStarPop(x, y + 0.45, z, 0x52ff88, 1.45 * sc, 10, 'bubble');
  }

  /**
   * Eternal Island monster SPAWN FX (ตอนเกิด):
   * Astral beast summoning seal on the ground + converging prism pillars + inward-gathering wisps.
   */
  public eternalMonsterSpawnFx(
    x: number,
    y: number,
    z: number,
    c: number,
    scale = 1,
    isBoss = false,
    isElite = false
  ): void {
    if (this.fx.length >= this.maxFx + 15) return;
    const pw = Math.max(0.75, Math.min(1.65, scale * (isBoss ? 1.32 : isElite ? 1.14 : 1.0)));

    const hexGeo = this.getSharedRingGeo(0.85, 6);
    const bladeGeo = this.getCultSharedGeo('emfx_blade_unit', () => this.buildSharpBladeGeo(1.0, 1.0));
    const pillarGeo = this.getCultSharedGeo('emfx_spawn_pillar_unit', () => new THREE.CylinderGeometry(0.015, 0.048, 1.0, 4));

    const root = new THREE.Group();
    root.position.set(x, y, z);
    this.scene.add(root);

    // 1. Ground astral summoning sigil (hexagonal outer ring + sharp star blades)
    const sigilGrp = new THREE.Group();
    sigilGrp.position.y = 0.04;
    root.add(sigilGrp);
    const hexMat = new THREE.MeshBasicMaterial({
      color: c,
      transparent: true,
      opacity: 0.84,
      side: THREE.DoubleSide,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    hexMat.userData.baseOp = 0.84;
    const hexMesh = new THREE.Mesh(hexGeo, hexMat);
    hexMesh.rotation.x = -Math.PI / 2;
    hexMesh.scale.setScalar(0.54 * pw);
    hexMesh.renderOrder = 5;
    sigilGrp.add(hexMesh);

    const bladeMatA = new THREE.MeshBasicMaterial({
      color: c,
      transparent: true,
      opacity: 0.8,
      side: THREE.DoubleSide,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    bladeMatA.userData.baseOp = 0.8;
    const bladeMatB = new THREE.MeshBasicMaterial({
      color: 0xffd89e,
      transparent: true,
      opacity: 0.8,
      side: THREE.DoubleSide,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    bladeMatB.userData.baseOp = 0.8;

    const arms = isBoss ? 6 : 4;
    for (let i = 0; i < arms; i++) {
      const ang = (i / arms) * Math.PI * 2;
      const bm = new THREE.Mesh(bladeGeo, i % 2 === 0 ? bladeMatA : bladeMatB);
      bm.scale.set(0.1 * pw, 1, 0.56 * pw);
      bm.rotation.y = ang;
      bm.renderOrder = 5;
      sigilGrp.add(bm);
    }

    // 2. Converging summon rune pillars (tighten inward as beast materializes)
    const pillarsGrp = new THREE.Group();
    root.add(pillarsGrp);
    const pilMatA = new THREE.MeshBasicMaterial({
      color: c,
      transparent: true,
      opacity: 0.68,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    pilMatA.userData.baseOp = 0.68;
    const pilMatB = new THREE.MeshBasicMaterial({
      color: 0xffe4b5,
      transparent: true,
      opacity: 0.68,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    pilMatB.userData.baseOp = 0.68;

    const pillarCount = isBoss ? 6 : 4;
    for (let i = 0; i < pillarCount; i++) {
      const ang = (i / pillarCount) * Math.PI * 2 + Math.PI / pillarCount;
      const rad = 0.44 * pw;
      const pm = new THREE.Mesh(pillarGeo, i % 2 === 0 ? pilMatA : pilMatB);
      pm.scale.set(pw, 0.96 * pw, pw);
      pm.position.set(Math.sin(ang) * rad, 0.48 * pw, Math.cos(ang) * rad);
      pm.rotation.y = ang + Math.PI / 4;
      pm.renderOrder = 6;
      pillarsGrp.add(pm);
    }

    const life = 0.56;
    this.fx.push({
      m: root,
      l: life,
      t: life,
      disposeGroup: true,
      eternalFx: {
        kind: 'spawn',
        spin: 2.5,
        baseScale: 1,
        pillars: pillarsGrp,
        sigil: sigilGrp,
      },
    });

    this.softRing(x, y + 0.03, z, c, 0.48 * pw, -0.58, 0.42, 0.65, -Math.PI / 2, 0, 0.82);

    // Inward-spiraling materializing motes
    const nMotes = isBoss ? 8 : 5;
    const psCap = Math.max(12, this.maxParticles - 5);
    for (let i = 0; i < nMotes && this.ps.length < psCap; i++) {
      const ang = (i / nMotes) * Math.PI * 2 + rnd(-0.2, 0.2);
      const rad = rnd(0.45, 0.66) * pw;
      const sz = rnd(0.018, 0.028) * pw;
      const inSpd = rnd(0.9, 1.45) * pw;
      this.spawnParticle(
        this.octGeo,
        x + Math.sin(ang) * rad,
        y + rnd(0.08, 0.34),
        z + Math.cos(ang) * rad,
        i % 2 === 0 ? c : 0xffdf9a,
        c,
        sz * 0.55,
        sz * 1.9,
        sz * 0.55,
        -Math.sin(ang) * inSpd,
        rnd(0.75, 1.45),
        -Math.cos(ang) * inSpd,
        rnd(0.28, 0.42),
        { opacity: 0.88, grav: -1.1, drag: 3.4, spin: 10, floor: y + 0.02 }
      );
    }
  }

  /**
   * Monster VANISH FX (ตอนหายไป):
   * Calm silver-violet mist rings rising & contracting softly — non-lethal banishment
   * after the KO dimensional portal closes or when monsters phase out.
   */
  public eternalMonsterVanishFx(x: number, y: number, z: number, c: number, scale = 1): void {
    if (this.fx.length >= this.maxFx + 15) return;
    const pw = Math.max(0.75, Math.min(1.5, scale));

    const ringGeo = this.getSharedRingGeo(0.78, 8);
    const diamondGeo = this.getCultSharedGeo('emfx_diamond_unit', () => this.buildDiamondPlateGeo(1.0, 1.0));

    const root = new THREE.Group();
    root.position.set(x, y, z);
    this.scene.add(root);

    const ringsGrp = new THREE.Group();
    ringsGrp.position.y = 0.08;
    root.add(ringsGrp);

    const mistColors = [0xc4b5fd, 0x93c5fd, c];
    for (let i = 0; i < 2; i++) {
      const rMat = new THREE.MeshBasicMaterial({
        color: mistColors[i],
        transparent: true,
        opacity: 0.62 - i * 0.12,
        side: THREE.DoubleSide,
        depthWrite: false,
      });
      rMat.userData.baseOp = 0.62 - i * 0.12;
      const rm = new THREE.Mesh(ringGeo, rMat);
      rm.rotation.x = -Math.PI / 2;
      rm.scale.setScalar((0.4 - i * 0.06) * pw);
      rm.position.y = i * 0.14 * pw;
      rm.renderOrder = 5;
      ringsGrp.add(rm);
    }

    // Soft shrinking diamond veil plates drifting upward
    const sigilGrp = new THREE.Group();
    sigilGrp.position.y = 0.34 * pw;
    root.add(sigilGrp);
    const veilMats = mistColors.map((mc) => {
      const m = new THREE.MeshBasicMaterial({
        color: mc,
        transparent: true,
        opacity: 0.56,
        side: THREE.DoubleSide,
        depthWrite: false,
      });
      m.userData.baseOp = 0.56;
      return m;
    });
    for (let i = 0; i < 4; i++) {
      const ang = (i / 4) * Math.PI * 2;
      const rad = 0.3 * pw;
      const dm = new THREE.Mesh(diamondGeo, veilMats[i % veilMats.length]);
      dm.scale.set(0.11 * pw, 0.32 * pw, 1);
      dm.position.set(Math.sin(ang) * rad, 0, Math.cos(ang) * rad);
      dm.rotation.y = ang;
      dm.renderOrder = 5;
      sigilGrp.add(dm);
    }

    const life = 0.52;
    this.fx.push({
      m: root,
      l: life,
      t: life,
      disposeGroup: true,
      eternalFx: {
        kind: 'vanish',
        spin: 1.4,
        baseScale: 1,
        rings: ringsGrp,
        sigil: sigilGrp,
      },
    });

    // Quiet ascending mist motes (no burst flash, no gravity drop)
    const psCap = Math.max(12, this.maxParticles - 5);
    for (let i = 0; i < 6 && this.ps.length < psCap; i++) {
      const ang = (i / 6) * Math.PI * 2 + rnd(-0.3, 0.3);
      const rad = rnd(0.08, 0.28) * pw;
      const sz = rnd(0.015, 0.025) * pw;
      this.spawnParticle(
        this.octGeo,
        x + Math.sin(ang) * rad,
        y + rnd(0.14, 0.52) * pw,
        z + Math.cos(ang) * rad,
        i % 2 === 0 ? 0xd8b4fe : 0xbae6fd,
        0x7c3aed,
        sz * 0.72,
        sz * 1.1,
        sz * 0.72,
        Math.sin(ang) * 0.18,
        rnd(0.65, 1.15),
        Math.cos(ang) * 0.18,
        rnd(0.32, 0.48),
        { opacity: 0.65, grav: -0.85, drag: 3.2, spin: 4.5, floor: y + 0.02 }
      );
    }
  }

  /**
   * Monster SLAIN FX (ตอนสังหารมอนสเตอร์):
   * High-energy finisher cross-slash + directional soul shatter + radiant burst,
   * unmistakably distinct from spawn and non-lethal vanish.
   */
  public eternalMonsterSlainFx(
    x: number,
    y: number,
    z: number,
    monsterColor: number,
    killerColor: number,
    yaw = 0,
    scale = 1,
    isBoss = false,
    isElite = false
  ): void {
    const pw = Math.max(0.85, Math.min(1.75, scale * (isBoss ? 1.38 : isElite ? 1.16 : 1.0)));

    // 1. Crisp directional X-finisher cross slashes + bright core flash
    if (this.fx.length < this.maxFx + 8) {
      this.slash(x, y + 0.44 * pw, z, yaw, killerColor, 0.48, 0.84 * pw, 2.55);
      this.slash(x, y + 0.42 * pw, z, yaw + 0.28, 0xfff8dc, -0.52, 0.72 * pw, 2.25);
      this.flash(x, y + 0.44 * pw, z, 0xfff8e2, 0.38 * pw, 0.14, this.octGeo);
      this.flash(x, y + 0.44 * pw, z, killerColor, 0.54 * pw, 0.22, this.octGeo);
    }

    if (this.fx.length < this.maxFx + 15) {
      const bladeGeo = this.getCultSharedGeo('emfx_blade_unit', () => this.buildSharpBladeGeo(1.0, 1.0));
      const soulPrismGeo = this.getCultSharedGeo('emfx_soul_prism_unit', () => new THREE.CylinderGeometry(0.06, 0.22, 1.0, 4));
      const diamondGeo = this.getCultSharedGeo('emfx_diamond_unit', () => this.buildDiamondPlateGeo(1.0, 1.0));

      const root = new THREE.Group();
      root.position.set(x, y, z);
      root.rotation.y = yaw;
      this.scene.add(root);

      // 2. Ground burst star shockwave in killer + monster accents
      const sigilGrp = new THREE.Group();
      sigilGrp.position.y = 0.05;
      root.add(sigilGrp);
      const starColors = [killerColor, 0xfff8dc, monsterColor];
      const starMats = starColors.map((sc) => {
        const m = new THREE.MeshBasicMaterial({
          color: sc,
          transparent: true,
          opacity: 0.92,
          side: THREE.DoubleSide,
          depthWrite: false,
          blending: THREE.AdditiveBlending,
        });
        m.userData.baseOp = 0.92;
        return m;
      });
      const armCount = isBoss ? 8 : 6;
      for (let i = 0; i < armCount; i++) {
        const ang = (i / armCount) * Math.PI * 2;
        const isMajor = i % 2 === 0;
        const matIdx = isMajor ? 0 : i % 3 === 1 ? 1 : 2;
        const bm = new THREE.Mesh(bladeGeo, starMats[matIdx]);
        bm.scale.set((isMajor ? 0.16 : 0.1) * pw, 1, (isMajor ? 0.96 : 0.68) * pw);
        bm.rotation.y = ang;
        bm.renderOrder = 6;
        sigilGrp.add(bm);
      }

      // 3. Ascending soul-release diamond prism flash at center
      const pillarsGrp = new THREE.Group();
      root.add(pillarsGrp);
      const soulMat = new THREE.MeshBasicMaterial({
        color: 0xfff6d2,
        transparent: true,
        opacity: 0.82,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      });
      soulMat.userData.baseOp = 0.82;
      const soulH = (isBoss ? 2.1 : 1.55) * pw;
      const soulMesh = new THREE.Mesh(soulPrismGeo, soulMat);
      soulMesh.scale.set(pw, soulH, pw);
      soulMesh.position.y = soulH * 0.5;
      soulMesh.renderOrder = 7;
      pillarsGrp.add(soulMesh);

      // 4. Outward flying shatter crystal plates
      const shardMats = [0xfff8dc, monsterColor, killerColor].map((sc) => {
        const m = new THREE.MeshBasicMaterial({
          color: sc,
          transparent: true,
          opacity: 0.94,
          side: THREE.DoubleSide,
          depthWrite: false,
          blending: THREE.AdditiveBlending,
        });
        m.userData.baseOp = 0.94;
        return m;
      });
      const shards: { mesh: THREE.Object3D; dx: number; dy: number; dz: number; speed: number; spin: number }[] = [];
      const shardCount = isBoss ? 8 : isElite ? 6 : 5;
      for (let i = 0; i < shardCount; i++) {
        const ang = (i / shardCount) * Math.PI * 2 + rnd(-0.2, 0.2);
        const sm = new THREE.Mesh(diamondGeo, shardMats[i % 3]);
        sm.scale.set(0.14 * pw, 0.34 * pw, 1);
        sm.position.set(Math.sin(ang) * 0.14 * pw, 0.42 * pw, Math.cos(ang) * 0.14 * pw);
        sm.rotation.y = ang;
        sm.rotation.x = -0.35;
        sm.renderOrder = 7;
        root.add(sm);
        shards.push({
          mesh: sm,
          dx: Math.sin(ang),
          dy: rnd(0.45, 0.95),
          dz: Math.cos(ang),
          speed: rnd(1.8, 3.0) * pw,
          spin: rnd(6, 12) * (i % 2 === 0 ? 1 : -1),
        });
      }

      const life = isBoss ? 0.68 : isElite ? 0.56 : 0.48;
      this.fx.push({
        m: root,
        l: life,
        t: life,
        disposeGroup: true,
        eternalFx: {
          kind: 'slain',
          spin: isBoss ? 3.8 : 3.0,
          baseScale: 0.55,
          pillars: pillarsGrp,
          sigil: sigilGrp,
          shards,
        },
      });
    }

    // 5. High-energy outward octahedral soul shards with gravity arc
    const nSparks = isBoss ? 14 : isElite ? 10 : 8;
    for (let i = 0; i < nSparks && this.ps.length < this.maxParticles; i++) {
      const ang = yaw + (i / nSparks) * Math.PI * 2 + rnd(-0.24, 0.24);
      const spd = rnd(1.45, 2.95) * pw;
      const sz = rnd(0.022, 0.04) * pw;
      const pCol = i % 3 === 0 ? 0xfff8dc : i % 3 === 1 ? monsterColor : killerColor;
      this.spawnParticle(
        this.octGeo,
        x + Math.sin(ang) * 0.1,
        y + rnd(0.24, 0.62) * pw,
        z + Math.cos(ang) * 0.1,
        pCol,
        killerColor,
        sz * 0.62,
        sz * 1.9,
        sz * 0.62,
        Math.sin(ang) * spd,
        rnd(1.75, 3.6) * pw,
        Math.cos(ang) * spd,
        rnd(0.28, 0.46),
        { opacity: 0.96, grav: 11.2, drag: 3.4, spin: 18, floor: y + 0.03 }
      );
    }
  }

  public bossSlamDust(x: number, y: number, z: number, color: number, scale = 1): void {
    const pw = Math.max(0.6, Math.min(1.6, scale));
    if (this.fx.length < this.maxFx + 10) {
      this.wave(x, z, color, 1.05 * pw, y + 0.05);
      this.wave(x, z, 0xfff0c8, 0.65 * pw, y + 0.06);
    }
    const n = Math.round(7 * pw);
    for (let i = 0; i < n && this.ps.length < this.maxParticles; i++) {
      const ang = (i / n) * Math.PI * 2 + rnd(-0.22, 0.22);
      const spd = rnd(1.3, 2.5) * pw;
      const sz = rnd(0.024, 0.044) * pw;
      this.spawnParticle(
        this.octGeo,
        x + Math.sin(ang) * 0.25 * pw,
        y + 0.08,
        z + Math.cos(ang) * 0.25 * pw,
        i % 2 === 0 ? color : 0xe8dcc8,
        i % 2 === 0 ? color : 0x5c4a38,
        sz * 1.15,
        sz * 0.72,
        sz * 1.15,
        Math.sin(ang) * spd,
        rnd(0.95, 1.95) * pw,
        Math.cos(ang) * spd,
        rnd(0.24, 0.38),
        { opacity: 0.88, grav: 9.5, drag: 3.6, spin: 12, floor: y + 0.03 }
      );
    }
  }

  public cancelBossUltFx(ownerKey: string): void {
    if (!ownerKey) return;
    for (let i = this.fx.length - 1; i >= 0; i--) {
      const f = this.fx[i];
      if (f.bossUltFx?.ownerKey === ownerKey) {
        this.scene.remove(f.m);
        this.disposeObjectTree(f.m);
        this.fx.splice(i, 1);
      }
    }
  }

  public cancelAllBossUltFx(): void {
    for (let i = this.fx.length - 1; i >= 0; i--) {
      const f = this.fx[i];
      if (f.bossUltFx) {
        this.scene.remove(f.m);
        this.disposeObjectTree(f.m);
        this.fx.splice(i, 1);
      }
    }
  }

  public bossUltCharge(
    x: number,
    y: number,
    z: number,
    color: number,
    zType: number,
    scale = 1,
    dur = 0.62,
    ownerKey?: string
  ): void {
    if (ownerKey) this.cancelBossUltFx(ownerKey);
    if (this.fx.length >= this.maxFx + 35) return;

    const pw = Math.max(0.75, Math.min(1.5, scale));
    const life = Math.max(0.3, Math.min(1.1, dur));
    const root = new THREE.Group();
    root.position.set(x, y, z);
    this.scene.add(root);

    // 1. Ground runic warning ring + 8-point star array
    const sigilGrp = new THREE.Group();
    sigilGrp.position.y = 0.055;
    root.add(sigilGrp);

    const outerRingGeo = new THREE.RingGeometry(1.92 * pw, 2.14 * pw, 24);
    const outerRingMat = new THREE.MeshBasicMaterial({
      color,
      transparent: true,
      opacity: 0.78,
      side: THREE.DoubleSide,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    outerRingMat.userData.baseOp = 0.78;
    const ringOuter = new THREE.Mesh(outerRingGeo, outerRingMat);
    ringOuter.rotation.x = -Math.PI / 2;
    ringOuter.renderOrder = 5;
    sigilGrp.add(ringOuter);

    const innerRingGeo = new THREE.RingGeometry(1.15 * pw, 1.3 * pw, 16);
    const innerRingMat = new THREE.MeshBasicMaterial({
      color: 0xfff8dc,
      transparent: true,
      opacity: 0.85,
      side: THREE.DoubleSide,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    innerRingMat.userData.baseOp = 0.85;
    const ring = new THREE.Mesh(innerRingGeo, innerRingMat);
    ring.rotation.x = -Math.PI / 2;
    ring.renderOrder = 6;
    sigilGrp.add(ring);

    for (let i = 0; i < 8; i++) {
      const ang = (i / 8) * Math.PI * 2;
      const isMaj = i % 2 === 0;
      const bGeo = this.buildSharpBladeGeo((isMaj ? 1.88 : 1.34) * pw, (isMaj ? 0.16 : 0.1) * pw);
      const bOp = isMaj ? 0.84 : 0.66;
      const bMat = new THREE.MeshBasicMaterial({
        color: isMaj ? color : 0xfff8dc,
        transparent: true,
        opacity: bOp,
        side: THREE.DoubleSide,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      });
      bMat.userData.baseOp = bOp;
      const bm = new THREE.Mesh(bGeo, bMat);
      bm.rotation.y = ang;
      bm.renderOrder = 5;
      sigilGrp.add(bm);
    }

    // 2. Converging light ribbons pulling inward toward boss chest
    const beamsGrp = new THREE.Group();
    root.add(beamsGrp);
    for (let i = 0; i < 4; i++) {
      const ang = (i / 4) * Math.PI * 2 + Math.PI / 4;
      const rad = 1.35 * pw;
      const pGeo = new THREE.CylinderGeometry(0.025 * pw, 0.11 * pw, 2.2 * pw, 4, 1, true);
      const pOp = 0.68;
      const pMat = new THREE.MeshBasicMaterial({
        color: i % 2 === 0 ? color : 0xfff6d2,
        transparent: true,
        opacity: pOp,
        side: THREE.DoubleSide,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      });
      pMat.userData.baseOp = pOp;
      const pm = new THREE.Mesh(pGeo, pMat);
      pm.position.set(Math.sin(ang) * rad, 1.15 * pw, Math.cos(ang) * rad);
      pm.rotation.z = -Math.sin(ang) * 0.34;
      pm.rotation.x = Math.cos(ang) * 0.34;
      pm.renderOrder = 6;
      beamsGrp.add(pm);
    }

    // 3. Gathering energy core around boss torso
    const coreGrp = new THREE.Group();
    coreGrp.position.y = 1.25 * pw;
    root.add(coreGrp);
    const coreMat = new THREE.MeshBasicMaterial({
      color: 0xfff8e0,
      transparent: true,
      opacity: 0.72,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    coreMat.userData.baseOp = 0.72;
    const coreMesh = new THREE.Mesh(this.octGeo, coreMat);
    coreMesh.scale.setScalar(0.32 * pw);
    coreMesh.renderOrder = 7;
    coreGrp.add(coreMesh);

    const haloGeo = new THREE.TorusGeometry(0.75 * pw, 0.045 * pw, 4, 14);
    const haloMat = new THREE.MeshBasicMaterial({
      color,
      transparent: true,
      opacity: 0.82,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    haloMat.userData.baseOp = 0.82;
    const haloMesh = new THREE.Mesh(haloGeo, haloMat);
    haloMesh.rotation.x = Math.PI * 0.38;
    haloMesh.renderOrder = 7;
    coreGrp.add(haloMesh);

    this.fx.push({
      m: root,
      l: life,
      t: life,
      disposeGroup: true,
      bossUltFx: {
        kind: 'charge',
        ownerKey,
        zType: zType % 4,
        spin: 3.8,
        baseScale: pw,
        sigil: sigilGrp,
        ring,
        ringOuter,
        core: coreGrp,
        beams: beamsGrp,
      },
    });
  }

  public bossUltRelease(
    x: number,
    y: number,
    z: number,
    yaw: number,
    color: number,
    zType: number,
    scale = 1,
    ownerKey?: string,
    fullFx = true
  ): void {
    if (ownerKey) this.cancelBossUltFx(ownerKey);
    if (this.fx.length >= this.maxFx + 35) return;

    const pw = Math.max(0.75, Math.min(1.5, scale));
    const kind = ((zType % 4) + 4) % 4;
    const life = kind === 1 ? 0.72 : 0.76;
    const root = new THREE.Group();
    root.position.set(x, y, z);
    root.rotation.y = yaw;
    this.scene.add(root);

    // 1. Expanding outer shockwave + blazing inner core ring + 8-point ground light star
    const outerRingGeo = new THREE.RingGeometry(0.95 * pw, 1.38 * pw, 24);
    const outerRingMat = new THREE.MeshBasicMaterial({
      color,
      transparent: true,
      opacity: 0.92,
      side: THREE.DoubleSide,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    outerRingMat.userData.baseOp = 0.92;
    const ringOuter = new THREE.Mesh(outerRingGeo, outerRingMat);
    ringOuter.position.y = 0.06;
    ringOuter.rotation.x = -Math.PI / 2;
    ringOuter.renderOrder = 6;
    root.add(ringOuter);

    const innerRingGeo = new THREE.RingGeometry(0.55 * pw, 0.88 * pw, 20);
    const innerRingMat = new THREE.MeshBasicMaterial({
      color: 0xfff8dc,
      transparent: true,
      opacity: 0.95,
      side: THREE.DoubleSide,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    innerRingMat.userData.baseOp = 0.95;
    const ring = new THREE.Mesh(innerRingGeo, innerRingMat);
    ring.position.y = 0.075;
    ring.rotation.x = -Math.PI / 2;
    ring.renderOrder = 7;
    root.add(ring);

    const sigilGrp = new THREE.Group();
    sigilGrp.position.y = 0.068;
    root.add(sigilGrp);
    for (let i = 0; i < 8; i++) {
      const ang = (i / 8) * Math.PI * 2;
      const isMaj = i % 2 === 0;
      const bGeo = this.buildSharpBladeGeo((isMaj ? 2.25 : 1.55) * pw, (isMaj ? 0.28 : 0.16) * pw);
      const bOp = isMaj ? 0.9 : 0.78;
      const bMat = new THREE.MeshBasicMaterial({
        color: isMaj ? color : 0xfff8dc,
        transparent: true,
        opacity: bOp,
        side: THREE.DoubleSide,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      });
      bMat.userData.baseOp = bOp;
      const bm = new THREE.Mesh(bGeo, bMat);
      bm.rotation.y = ang;
      bm.renderOrder = 6;
      sigilGrp.add(bm);
    }

    // 2. Central towering light pillar (outer colored prism + bright white inner core)
    const beamsGrp = new THREE.Group();
    root.add(beamsGrp);
    const pillarSegs = kind === 0 || kind === 3 ? 8 : 6;
    const pillarH = (kind === 1 ? 4.4 : 5.6) * pw;
    const outerPGeo = new THREE.CylinderGeometry(0.46 * pw, 0.88 * pw, pillarH, pillarSegs, 1, true);
    const outerPMat = new THREE.MeshBasicMaterial({
      color,
      transparent: true,
      opacity: 0.62,
      side: THREE.DoubleSide,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    outerPMat.userData.baseOp = 0.62;
    const outerPMesh = new THREE.Mesh(outerPGeo, outerPMat);
    outerPMesh.position.y = pillarH * 0.5;
    outerPMesh.renderOrder = 6;
    beamsGrp.add(outerPMesh);

    const innerPGeo = new THREE.CylinderGeometry(0.18 * pw, 0.36 * pw, pillarH * 1.06, 6, 1, true);
    const innerPMat = new THREE.MeshBasicMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.9,
      side: THREE.DoubleSide,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    innerPMat.userData.baseOp = 0.9;
    const innerPMesh = new THREE.Mesh(innerPGeo, innerPMat);
    innerPMesh.position.y = pillarH * 0.52;
    innerPMesh.renderOrder = 7;
    beamsGrp.add(innerPMesh);

    let boltsGrp: THREE.Group | undefined;
    let spikes: { mesh: THREE.Object3D; dx: number; dz: number; baseY: number; speed: number; targetScaleY: number }[] | undefined;
    let blades: { mesh: THREE.Object3D; dx: number; dz: number; speed: number; spin: number }[] | undefined;

    if (kind === 0) {
      // Zone 0: Sky-Shattering Thunder Slam — 4 jagged golden-cyan lightning bolts around impact
      boltsGrp = new THREE.Group();
      root.add(boltsGrp);
      for (let i = 0; i < 4; i++) {
        const ang = (i / 4) * Math.PI * 2 + 0.35;
        const rad = 1.45 * pw;
        const bWrap = new THREE.Group();
        bWrap.position.set(Math.sin(ang) * rad, 0, Math.cos(ang) * rad);
        const segCount = 3;
        for (let s = 0; s < segCount; s++) {
          const segH = 1.45 * pw;
          const bGeo = new THREE.CylinderGeometry(0.055 * pw, 0.08 * pw, segH, 4);
          const bOp = s % 2 === 0 ? 0.95 : 0.85;
          const bMat = new THREE.MeshBasicMaterial({
            color: s % 2 === 0 ? 0xfff8dc : 0x52e8ff,
            transparent: true,
            opacity: bOp,
            depthWrite: false,
            blending: THREE.AdditiveBlending,
          });
          bMat.userData.baseOp = bOp;
          const bm = new THREE.Mesh(bGeo, bMat);
          bm.position.set((s % 2 === 0 ? 1 : -1) * 0.16 * pw, (s + 0.5) * segH * 0.9, 0);
          bm.rotation.z = (s % 2 === 0 ? -1 : 1) * 0.24;
          bm.renderOrder = 8;
          bWrap.add(bm);
        }
        boltsGrp.add(bWrap);
      }
    } else if (kind === 1) {
      // Zone 1: Tempest Gale Blade Nova — vortex rings + 8 radiating crescent gale blades
      boltsGrp = new THREE.Group();
      root.add(boltsGrp);
      for (let t = 0; t < 3; t++) {
        const tGeo = new THREE.TorusGeometry((0.72 + t * 0.44) * pw, (0.065 - t * 0.01) * pw, 5, 18);
        const tOp = 0.82 - t * 0.14;
        const tMat = new THREE.MeshBasicMaterial({
          color: t === 0 ? 0xfff8dc : color,
          transparent: true,
          opacity: tOp,
          depthWrite: false,
          blending: THREE.AdditiveBlending,
        });
        tMat.userData.baseOp = tOp;
        const tm = new THREE.Mesh(tGeo, tMat);
        tm.position.y = (0.42 + t * 0.85) * pw;
        tm.rotation.x = Math.PI * 0.5 + (t % 2 === 0 ? 0.12 : -0.12);
        tm.renderOrder = 7;
        boltsGrp.add(tm);
      }

      blades = [];
      for (let i = 0; i < 8; i++) {
        const ang = (i / 8) * Math.PI * 2;
        const cGeo = buildCrescentSlashGeo(0.75 * pw, 0.22 * pw, Math.PI * 0.72, 10);
        const cOp = i % 2 === 0 ? 0.92 : 0.8;
        const cMat = new THREE.MeshBasicMaterial({
          color: i % 2 === 0 ? color : 0xd8fff4,
          transparent: true,
          opacity: cOp,
          side: THREE.DoubleSide,
          depthWrite: false,
          blending: THREE.AdditiveBlending,
        });
        cMat.userData.baseOp = cOp;
        const cm = new THREE.Mesh(cGeo, cMat);
        cm.position.set(Math.sin(ang) * 0.35 * pw, (0.36 + (i % 2) * 0.24) * pw, Math.cos(ang) * 0.35 * pw);
        cm.rotation.y = ang;
        cm.rotation.x = 0.14 * (i % 2 === 0 ? 1 : -1);
        cm.renderOrder = 8;
        root.add(cm);
        blades.push({ mesh: cm, dx: Math.sin(ang), dz: Math.cos(ang), speed: 3.1 * pw, spin: 5.5 });
      }
    } else if (kind === 2) {
      // Zone 2: Volcanic Eruption Cataclysm — 6 erupting magma crystal pillars
      spikes = [];
      for (let i = 0; i < 6; i++) {
        const ang = (i / 6) * Math.PI * 2;
        const rad = 1.28 * pw;
        const sGeo = new THREE.ConeGeometry(0.24 * pw, 1.85 * pw, 5);
        const sOp = i % 2 === 0 ? 0.94 : 0.84;
        const sMat = new THREE.MeshBasicMaterial({
          color: i % 2 === 0 ? 0xff7820 : 0xffe066,
          transparent: true,
          opacity: sOp,
          depthWrite: false,
          blending: THREE.AdditiveBlending,
        });
        sMat.userData.baseOp = sOp;
        const sm = new THREE.Mesh(sGeo, sMat);
        sm.position.set(Math.sin(ang) * rad, 0.15 * pw, Math.cos(ang) * rad);
        sm.rotation.z = -Math.sin(ang) * 0.32;
        sm.rotation.x = Math.cos(ang) * 0.32;
        sm.scale.set(1, 0.2, 1);
        sm.renderOrder = 7;
        root.add(sm);
        spikes.push({
          mesh: sm,
          dx: Math.sin(ang),
          dz: Math.cos(ang),
          baseY: 0.75 * pw,
          speed: 1.05 * pw,
          targetScaleY: 1.15,
        });
      }
    } else {
      // Zone 3: Abyssal Starfall Annihilation — celestial halo + 5 plunging astral star spears
      boltsGrp = new THREE.Group();
      root.add(boltsGrp);
      const cHaloGeo = new THREE.TorusGeometry(1.55 * pw, 0.08 * pw, 5, 20);
      const cHaloMat = new THREE.MeshBasicMaterial({
        color: 0xff90e8,
        transparent: true,
        opacity: 0.86,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      });
      cHaloMat.userData.baseOp = 0.86;
      const cHalo = new THREE.Mesh(cHaloGeo, cHaloMat);
      cHalo.position.y = 2.4 * pw;
      cHalo.rotation.x = Math.PI * 0.44;
      cHalo.renderOrder = 7;
      boltsGrp.add(cHalo);

      for (let i = 0; i < 5; i++) {
        const ang = (i / 5) * Math.PI * 2;
        const rad = 1.48 * pw;
        const lGeo = new THREE.CylinderGeometry(0.06 * pw, 0.14 * pw, 3.3 * pw, 5, 1, true);
        const lOp = 0.88;
        const lMat = new THREE.MeshBasicMaterial({
          color: i % 2 === 0 ? 0xff4da6 : 0xd460ff,
          transparent: true,
          opacity: lOp,
          side: THREE.DoubleSide,
          depthWrite: false,
          blending: THREE.AdditiveBlending,
        });
        lMat.userData.baseOp = lOp;
        const lm = new THREE.Mesh(lGeo, lMat);
        lm.position.set(Math.sin(ang) * rad, 1.55 * pw, Math.cos(ang) * rad);
        lm.rotation.z = Math.sin(ang) * 0.22;
        lm.rotation.x = -Math.cos(ang) * 0.22;
        lm.renderOrder = 8;
        boltsGrp.add(lm);
      }
    }

    this.fx.push({
      m: root,
      l: life,
      t: life,
      disposeGroup: true,
      bossUltFx: {
        kind: 'release',
        ownerKey,
        zType: kind,
        spin: kind === 1 ? 6.2 : 3.2,
        baseScale: pw,
        sigil: sigilGrp,
        ring,
        ringOuter,
        beams: beamsGrp,
        bolts: boltsGrp,
        spikes,
        blades,
      },
    });

    if (fullFx) {
      this.flash(x, y + 1.05 * pw, z, 0xfff8dc, 1.15 * pw, 0.22, this.octGeo);
      const nSparks = 14;
      for (let i = 0; i < nSparks && this.ps.length < this.maxParticles; i++) {
        const ang = (i / nSparks) * Math.PI * 2 + rnd(-0.2, 0.2);
        const spd = rnd(2.1, 4.1) * pw;
        const sz = rnd(0.028, 0.05) * pw;
        this.spawnParticle(
          this.octGeo,
          x + Math.sin(ang) * 0.28 * pw,
          y + rnd(0.25, 0.95) * pw,
          z + Math.cos(ang) * 0.28 * pw,
          i % 3 === 0 ? 0xffffff : i % 3 === 1 ? color : 0xffe488,
          color,
          sz * 0.65,
          sz * 2.1,
          sz * 0.65,
          Math.sin(ang) * spd,
          rnd(1.8, 3.8) * pw,
          Math.cos(ang) * spd,
          rnd(0.28, 0.5),
          { opacity: 0.95, grav: 9.0, drag: 3.1, spin: 16, floor: y + 0.03 }
        );
      }
    }
  }

  public spawnGroundZone(
    key: string,
    kind: 'fire_pool' | 'storm_field' | 'seal_bell' | 'herb_mist',
    x: number,
    y: number,
    z: number,
    radius: number,
    duration: number
  ): void {
    const prev = this.gimmickZones.get(key);
    if (prev) {
      this.scene.remove(prev.grp);
      this.disposeObjectTree(prev.grp);
      this.gimmickZones.delete(key);
    }
    const grp = new THREE.Group();
    grp.position.set(x, y + 0.04, z);
    let ring: THREE.Object3D | undefined;
    let dome: THREE.Mesh | undefined;
    let disc: THREE.Mesh | undefined;

    if (kind === 'fire_pool') {
      const dGeo = new THREE.CircleGeometry(radius, 24);
      dGeo.rotateX(-Math.PI / 2);
      const dMat = new THREE.MeshBasicMaterial({
        color: 0xff5a1f,
        transparent: true,
        opacity: 0.34,
        depthWrite: false,
      });
      disc = new THREE.Mesh(dGeo, dMat);
      grp.add(disc);
      const rGeo = new THREE.RingGeometry(radius * 0.72, radius, 28);
      rGeo.rotateX(-Math.PI / 2);
      const rMat = new THREE.MeshBasicMaterial({
        color: 0xffb347,
        transparent: true,
        opacity: 0.78,
        side: THREE.DoubleSide,
        depthWrite: false,
      });
      const rMesh = new THREE.Mesh(rGeo, rMat);
      rMesh.position.y = 0.02;
      grp.add(rMesh);
      ring = rMesh;
    } else if (kind === 'storm_field') {
      const tex = this.getCultivationTexture('bagua');
      const dGeo = new THREE.PlaneGeometry(radius * 2, radius * 2);
      dGeo.rotateX(-Math.PI / 2);
      const dMat = new THREE.MeshBasicMaterial({
        map: tex,
        color: 0x38bdf8,
        transparent: true,
        opacity: 0.52,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      disc = new THREE.Mesh(dGeo, dMat);
      grp.add(disc);
      const rGeo = new THREE.TorusGeometry(radius * 0.94, 0.045, 6, 28);
      rGeo.rotateX(Math.PI / 2);
      const rMat = new THREE.MeshBasicMaterial({
        color: 0x7dd3fc,
        transparent: true,
        opacity: 0.85,
      });
      const rMesh = new THREE.Mesh(rGeo, rMat);
      rMesh.position.y = 0.08;
      grp.add(rMesh);
      ring = rMesh;
    } else if (kind === 'herb_mist') {
      // Jade & blossom herbal mist sanctuary circle
      const tex = this.getCultivationTexture('lotus');
      const dGeo = new THREE.PlaneGeometry(radius * 2, radius * 2);
      dGeo.rotateX(-Math.PI / 2);
      const dMat = new THREE.MeshBasicMaterial({
        map: tex,
        color: 0x34d399,
        transparent: true,
        opacity: 0.56,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      disc = new THREE.Mesh(dGeo, dMat);
      grp.add(disc);
      const rGeo = new THREE.TorusGeometry(radius * 0.92, 0.045, 6, 28);
      rGeo.rotateX(Math.PI / 2);
      const rMat = new THREE.MeshBasicMaterial({
        color: 0xf472b6,
        transparent: true,
        opacity: 0.78,
      });
      const rMesh = new THREE.Mesh(rGeo, rMat);
      rMesh.position.y = 0.08;
      grp.add(rMesh);
      ring = rMesh;
    } else {
      // seal_bell golden sanctuary ring + translucent bell dome
      const tex = this.getCultivationTexture('bagua');
      const dGeo = new THREE.PlaneGeometry(radius * 2, radius * 2);
      dGeo.rotateX(-Math.PI / 2);
      const dMat = new THREE.MeshBasicMaterial({
        map: tex,
        color: 0xffd24c,
        transparent: true,
        opacity: 0.58,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      disc = new THREE.Mesh(dGeo, dMat);
      grp.add(disc);
      const domeGeo = new THREE.SphereGeometry(radius * 0.92, 20, 12, 0, Math.PI * 2, 0, Math.PI * 0.5);
      const domeMat = new THREE.MeshBasicMaterial({
        color: 0xfde047,
        transparent: true,
        opacity: 0.14,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      dome = new THREE.Mesh(domeGeo, domeMat);
      grp.add(dome);
      const rGeo = new THREE.TorusGeometry(radius * 0.85, 0.045, 6, 28);
      rGeo.rotateX(Math.PI / 2);
      const rMat = new THREE.MeshBasicMaterial({
        color: 0xffe066,
        transparent: true,
        opacity: 0.85,
      });
      const rMesh = new THREE.Mesh(rGeo, rMat);
      rMesh.position.y = radius * 0.42;
      grp.add(rMesh);
      ring = rMesh;
    }

    this.scene.add(grp);
    this.gimmickZones.set(key, {
      grp,
      kind,
      radius,
      y,
      rem: duration,
      maxLife: duration,
      ring,
      dome,
      disc,
      sparkCd: 0.08,
      age: 0,
    });
  }

  public spawnCompanionUnit(
    key: string,
    kind: 'turret' | 'drone' | 'swords',
    x: number,
    y: number,
    z: number,
    duration: number
  ): void {
    const prev = this.gimmickCompanions.get(key);
    if (prev) {
      this.scene.remove(prev.grp);
      this.disposeObjectTree(prev.grp);
      this.gimmickCompanions.delete(key);
    }
    const grp = new THREE.Group();
    const baseY = y + (kind === 'turret' ? 0.58 : kind === 'swords' ? 0.98 : 1.15);
    grp.position.set(x, baseY, z);
    const head = new THREE.Group();
    grp.add(head);

    if (kind === 'turret') {
      const haloGeo = new THREE.TorusGeometry(0.32, 0.03, 6, 16);
      haloGeo.rotateX(Math.PI / 2);
      const halo = new THREE.Mesh(
        haloGeo,
        new THREE.MeshBasicMaterial({ color: 0xfbbf24, transparent: true, opacity: 0.85 })
      );
      halo.position.y = -0.22;
      grp.add(halo);
      const body = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.22, 0),
        new THREE.MeshStandardMaterial({ color: 0xb45309, emissive: 0xd97706, emissiveIntensity: 0.45, roughness: 0.35 })
      );
      head.add(body);
      const brlGeo = new THREE.BoxGeometry(0.065, 0.065, 0.48);
      const brlMat = new THREE.MeshStandardMaterial({ color: 0x334155, emissive: 0xf59e0b, emissiveIntensity: 0.3, roughness: 0.4 });
      const b1 = new THREE.Mesh(brlGeo, brlMat);
      b1.position.set(-0.11, 0.02, 0.18);
      const b2 = new THREE.Mesh(brlGeo, brlMat);
      b2.position.set(0.11, 0.02, 0.18);
      head.add(b1, b2);
      const core = new THREE.Mesh(
        new THREE.SphereGeometry(0.09, 8, 8),
        new THREE.MeshBasicMaterial({ color: 0xffe066 })
      );
      core.position.set(0, 0.18, 0);
      head.add(core);
    } else if (kind === 'swords') {
      // Orbiting 4-blade cyan-gold flying sword array
      const bladeGeo = new THREE.BoxGeometry(0.05, 0.018, 0.56);
      const hiltGeo = new THREE.BoxGeometry(0.16, 0.03, 0.045);
      const bladeMat = new THREE.MeshBasicMaterial({ color: 0x67e8f9 });
      const hiltMat = new THREE.MeshBasicMaterial({ color: 0xfde047 });
      for (let bi = 0; bi < 4; bi++) {
        const ang = (bi / 4) * Math.PI * 2;
        const sw = new THREE.Group();
        sw.position.set(Math.cos(ang) * 0.72, Math.sin(ang * 2) * 0.08, Math.sin(ang) * 0.72);
        sw.rotation.y = -ang;
        const b = new THREE.Mesh(bladeGeo, bladeMat);
        const h = new THREE.Mesh(hiltGeo, hiltMat);
        h.position.z = -0.18;
        sw.add(b, h);
        head.add(sw);
      }
      const ringGeo = new THREE.TorusGeometry(0.72, 0.018, 6, 24);
      ringGeo.rotateX(Math.PI / 2);
      const ring = new THREE.Mesh(
        ringGeo,
        new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.48 })
      );
      grp.add(ring);
    } else {
      // Repair / guardian drone
      const ringGeo = new THREE.TorusGeometry(0.28, 0.028, 6, 18);
      ringGeo.rotateX(Math.PI / 2);
      const ring = new THREE.Mesh(
        ringGeo,
        new THREE.MeshBasicMaterial({ color: 0x34d399, transparent: true, opacity: 0.9 })
      );
      head.add(ring);
      const core = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.16, 0),
        new THREE.MeshStandardMaterial({ color: 0x10b981, emissive: 0x6ee7b7, emissiveIntensity: 0.75, roughness: 0.25 })
      );
      head.add(core);
      const finGeo = new THREE.BoxGeometry(0.12, 0.04, 0.26);
      const finMat = new THREE.MeshStandardMaterial({ color: 0xd97706, emissive: 0x059669, emissiveIntensity: 0.25, roughness: 0.4 });
      const f1 = new THREE.Mesh(finGeo, finMat);
      f1.position.set(-0.3, 0, 0);
      const f2 = new THREE.Mesh(finGeo, finMat);
      f2.position.set(0.3, 0, 0);
      head.add(f1, f2);
    }

    this.scene.add(grp);
    this.wave(x, z, kind === 'turret' ? 0xfbbf24 : kind === 'swords' ? 0x67e8f9 : 0x34d399, 0.72, y + 0.08);
    this.gimmickCompanions.set(key, {
      grp,
      head,
      kind,
      baseY,
      rem: duration,
      maxLife: duration,
      age: 0,
      recoil: 0,
      targetYaw: 0,
    });
  }

  public aimCompanionUnit(key: string, targetX: number, targetZ: number): void {
    const c = this.gimmickCompanions.get(key);
    if (!c) return;
    c.targetYaw = Math.atan2(targetX - c.grp.position.x, targetZ - c.grp.position.z);
    c.recoil = 1;
  }

  public lightningDashStreak(
    fromX: number,
    fromZ: number,
    toX: number,
    toZ: number,
    y: number,
    color = 0x38bdf8
  ): void {
    const dx = toX - fromX;
    const dz = toZ - fromZ;
    const len = Math.max(0.25, Math.hypot(dx, dz));
    const midX = (fromX + toX) * 0.5;
    const midZ = (fromZ + toZ) * 0.5;
    const yaw = Math.atan2(dx, dz);
    const geo = new THREE.BoxGeometry(0.14, 0.055, len);
    const mat = new THREE.MeshBasicMaterial({
      color,
      transparent: true,
      opacity: 0.92,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const m = new THREE.Mesh(geo, mat);
    m.position.set(midX, y + 0.48, midZ);
    m.rotation.y = yaw;
    this.scene.add(m);
    this.fx.push({ m, mt: m, t: 0.34, l: 0.34, disposeGroup: true });
    this.wave(toX, toZ, color, 0.95, y + 0.08);
    this.burst(midX, y + 0.48, midZ, 0xe0f2fe, 7, 1.8, 0.07);
  }

  public update(rawDt: number): void {
    const dt = Math.min(Math.max(0, Number.isFinite(rawDt) ? rawDt : 0), 0.05);
    const deferredBoltImpacts: { x: number; y: number; z: number; c: number; yaw: number }[] = [];

    if (this.gimmickZones.size > 0) {
      for (const [k, zObj] of this.gimmickZones.entries()) {
        zObj.rem -= dt;
        zObj.age += dt;
        if (zObj.rem <= 0) {
          this.scene.remove(zObj.grp);
          this.disposeObjectTree(zObj.grp);
          this.gimmickZones.delete(k);
          continue;
        }
        const fadeOut = Math.min(1, zObj.rem / 0.7);
        const fadeIn = Math.min(1, zObj.age / 0.25);
        const env = fadeIn * fadeOut;
        if (zObj.disc) {
          (zObj.disc.material as THREE.MeshBasicMaterial).opacity =
            (zObj.kind === 'fire_pool' ? 0.34 : zObj.kind === 'storm_field' ? 0.5 : 0.56) *
            env *
            (0.9 + 0.1 * Math.sin(zObj.age * 5));
          if (zObj.kind !== 'fire_pool') zObj.disc.rotation.z += dt * (zObj.kind === 'seal_bell' ? 0.55 : -1.1);
        }
        if (zObj.ring) {
          zObj.ring.rotation.z += dt * (zObj.kind === 'storm_field' ? 1.8 : 0.9);
          (zObj.ring as THREE.Mesh).material &&
            (((zObj.ring as THREE.Mesh).material as THREE.MeshBasicMaterial).opacity = 0.82 * env);
        }
        if (zObj.dome) {
          (zObj.dome.material as THREE.MeshBasicMaterial).opacity =
            (0.11 + 0.04 * Math.sin(zObj.age * 4)) * env;
        }
        zObj.sparkCd -= dt;
        if (zObj.sparkCd <= 0) {
          zObj.sparkCd = zObj.kind === 'storm_field' ? 0.22 : zObj.kind === 'fire_pool' ? 0.2 : 0.36;
          const ang = Math.random() * Math.PI * 2;
          const rr = Math.sqrt(Math.random()) * zObj.radius * 0.82;
          const sx = zObj.grp.position.x + Math.cos(ang) * rr;
          const sz = zObj.grp.position.z + Math.sin(ang) * rr;
          const col =
            zObj.kind === 'fire_pool'
              ? 0xff7b29
              : zObj.kind === 'storm_field'
              ? 0x7dd3fc
              : zObj.kind === 'herb_mist'
              ? Math.random() < 0.5
                ? 0x6ee7b7
                : 0xf472b6
              : 0xfde047;
          this.burst(sx, zObj.y + 0.12, sz, col, 2, zObj.kind === 'seal_bell' || zObj.kind === 'herb_mist' ? 0.65 : 1.05, 0.055);
        }
      }
    }

    if (this.gimmickCompanions.size > 0) {
      for (const [k, c] of this.gimmickCompanions.entries()) {
        c.rem -= dt;
        c.age += dt;
        if (c.rem <= 0) {
          this.burst(
            c.grp.position.x,
            c.grp.position.y,
            c.grp.position.z,
            c.kind === 'turret' ? 0xfbbf24 : c.kind === 'swords' ? 0x67e8f9 : 0x34d399,
            6,
            1.2,
            0.07
          );
          this.scene.remove(c.grp);
          this.disposeObjectTree(c.grp);
          this.gimmickCompanions.delete(k);
          continue;
        }
        c.recoil = Math.max(0, c.recoil - dt * 5);
        c.grp.position.y = c.baseY + Math.sin(c.age * 3.8) * 0.09;
        if (c.kind === 'turret') {
          c.head.rotation.y = c.targetYaw;
          c.head.position.z = -c.recoil * 0.08;
        } else if (c.kind === 'swords') {
          c.head.rotation.y += dt * 4.4;
        } else {
          c.head.rotation.y += dt * 1.9;
        }
        const env = Math.min(1, c.age / 0.22) * Math.min(1, c.rem / 0.5);
        c.grp.scale.setScalar(Math.max(0.05, env));
      }
    }

    this.fx = this.fx.filter((f) => {
      if (!Number.isFinite(f.t) || !Number.isFinite(f.l) || f.l <= 0) {
        this.scene.remove(f.m);
        if (f.disposeGroup || f.rift || f.arc || f.bolt || f.thrust || f.beam || f.hitStar || f.martialFx || f.eternalFx || f.bossUltFx || f.skillSigFx || f.m.children.length > 0) {
          this.disposeObjectTree(f.m);
        } else {
          const o = (f.mt || f.m) as THREE.Mesh;
          if (o.material) (o.material as THREE.Material).dispose();
          if (o.geometry && !this.sharedGeos.has(o.geometry)) {
            o.geometry.dispose();
          }
        }
        return false;
      }
      f.t -= dt;
      const k = Math.min(1, Math.max(0, 1 - f.t / f.l));
      if (f.arc && f.mt) {
        const ease = 1 - Math.pow(1 - k, 4);
        const fade = k < 0.15 ? 1 : Math.pow(Math.max(0, 1 - (k - 0.15) / 0.85), 1.6);
        (f.mt.material as THREE.MeshBasicMaterial).opacity = 0.9 * fade;
        if (f.slash?.core) {
          (f.slash.core.material as THREE.MeshBasicMaterial).opacity = 0.95 * Math.pow(Math.max(0, 1 - k), 1.9);
        }
        const baseSc = f.slash?.baseScale ?? 0.76;
        f.m.scale.setScalar(baseSc + ease * 0.22);
        if (f.slash?.spin) {
          f.m.rotation.y += f.slash.spin * (1.15 - k * 0.55) * dt;
        }
      } else if (f.hitStar) {
        const ease = 1 - Math.pow(1 - k, 3.5);
        f.m.scale.setScalar(f.hitStar.baseScale * (0.72 + ease * 0.95));
        f.m.rotation.z += f.hitStar.spin * dt;
        const op = Math.pow(Math.max(0, 1 - k), 1.65);
        f.m.traverse((ch) => {
          const mesh = ch as THREE.Mesh;
          if (mesh.isMesh && mesh.material) {
            (mesh.material as THREE.MeshBasicMaterial).opacity = 0.94 * op;
          }
        });
      } else if (f.bolt) {
        const b = f.bolt;
        const arcH = b.arcH || 0;
        const curX = b.x0 + (b.x1 - b.x0) * k;
        const curY = b.y0 + (b.y1 - b.y0) * k + 4 * k * (1 - k) * arcH;
        const curZ = b.z0 + (b.z1 - b.z0) * k;
        f.m.position.set(curX, curY, curZ);
        if (arcH > 0.005) {
          const nk = Math.min(1, k + 0.05);
          _boltLookTarget.set(
            b.x0 + (b.x1 - b.x0) * nk,
            b.y0 + (b.y1 - b.y0) * nk + 4 * nk * (1 - nk) * arcH,
            b.z0 + (b.z1 - b.z0) * nk
          );
          f.m.lookAt(_boltLookTarget);
        }
        const snapIn = k < 0.14 ? 0.68 + (k / 0.14) * 0.32 : 1.0;
        const baseSc = (b.baseScale || 1) * snapIn;
        f.m.scale.setScalar(baseSc);
        if (b.spinGroup) {
          if (b.rollSpin) b.spinGroup.rotation.z += b.rollSpin * dt;
          if (b.yawSpin) b.spinGroup.rotation.y += b.yawSpin * dt;
        }
        const op = k > 0.84 ? (1 - k) / 0.16 : 0.96;
        if (k > 0.84) {
          f.m.traverse((ch) => {
            const mesh = ch as THREE.Mesh;
            if (mesh.isMesh && mesh.material) {
              (mesh.material as THREE.MeshBasicMaterial).opacity = op;
            }
          });
        }
        if (f.t <= 0 && b.hitBurst) {
          deferredBoltImpacts.push({ x: b.x1, y: b.y1, z: b.z1, c: b.c, yaw: b.yaw ?? 0 });
        }
      } else if (f.thrust) {
        const th = f.thrust;
        const ease = 1 - Math.pow(1 - k, 4);
        f.m.position.set(th.x0 + th.dx * ease, th.y0, th.z0 + th.dz * ease);
        const thin = Math.max(0.18, 1 - k * 0.8);
        f.m.scale.set(th.sx * thin, th.sy * thin, th.sz * (0.74 + ease * 0.64));
        if (th.collar) {
          const cSc = 1.45 + ease * 1.45;
          th.collar.scale.set(cSc, cSc, 1);
          th.collar.position.z = -0.38 + ease * 0.48;
        }
        const op = 0.92 * Math.pow(1 - k, 1.55);
        f.m.traverse((ch) => {
          const mesh = ch as THREE.Mesh;
          if (mesh.isMesh && mesh.material) {
            (mesh.material as THREE.MeshBasicMaterial).opacity = op;
          }
        });
      } else if (f.beam) {
        const bm = f.beam;
        const ease = 1 - Math.pow(1 - k, 3.5);
        const fade = k < 0.1 ? k / 0.1 : Math.pow(Math.max(0, 1 - (k - 0.1) / 0.9), 1.75);
        const radMul = 1.24 - ease * 0.92;
        f.m.scale.set(bm.r * radMul, bm.h * (0.86 + Math.min(1, k * 5) * 0.16), bm.r * radMul);
        if (bm.baseRing) {
          bm.baseRing.scale.setScalar(2.1 + ease * 2.8);
        }
        f.m.traverse((ch) => {
          const mesh = ch as THREE.Mesh;
          if (mesh.isMesh && mesh.material) {
            const isCore = mesh === bm.core;
            (mesh.material as THREE.MeshBasicMaterial).opacity = (isCore ? 0.96 : 0.82) * Math.max(0, fade);
          }
        });
      } else if (f.wind) {
        const m = f.m as THREE.Mesh;
        const w = f.wind;
        m.position.x += w.vx * dt;
        m.position.y += w.vy * dt;
        m.position.z += w.vz * dt;
        if (w.kind === 'ring') {
          const ease = 1 - Math.pow(1 - k, 4);
          const sc = w.sx * (1 + ease * w.grow);
          m.scale.set(sc, sc, sc);
          m.rotation.z += w.spin * dt;
          (m.material as THREE.Material & { opacity: number }).opacity = w.maxOp * (1 - k) * (1 - k);
        } else {
          const fade = k < 0.16 ? k / 0.16 : 1 - (k - 0.16) / 0.84;
          const thin = Math.max(0.22, 1 - k * 0.72);
          m.scale.set(w.sx * thin, w.sy * (0.85 + k * w.grow), w.sz * thin);
          (m.material as THREE.Material & { opacity: number }).opacity = w.maxOp * Math.max(0, fade);
        }
      } else if (f.rift) {
        const rf = f.rift;
        const elapsed = f.l - f.t;
        const openDur = 0.12;
        let openFrac = 1;
        let opMul = 1;
        let stretchY = 1;
        if (rf.initialOpen < 0.99 && elapsed < openDur) {
          const u = elapsed / openDur;
          if (u < 0.65) {
            const k1 = u / 0.65;
            openFrac = rf.initialOpen + (1.16 - rf.initialOpen) * (1 - (1 - k1) * (1 - k1));
            stretchY = 1.2 - 0.14 * k1;
          } else {
            const k2 = (u - 0.65) / 0.35;
            openFrac = 1.16 - 0.16 * k2;
            stretchY = 1.06 - 0.06 * k2;
          }
        }
        if (f.t < rf.closeWindow) {
          const cu = Math.max(0, f.t / Math.max(0.01, rf.closeWindow));
          openFrac *= Math.pow(cu, 1.55);
          stretchY = cu > 0.45 ? 1 + (1 - cu) * 0.25 : 0.35 + (cu / 0.45) * 0.78;
          opMul = cu > 0.22 ? 1 : cu / 0.22;
        }
        this.animateDimensionalRiftGroup(f.m as THREE.Group, dt, openFrac, opMul, stretchY);
      } else if (f.martialFx) {
        const mf = f.martialFx;
        const ease = 1 - Math.pow(1 - k, 3);
        const fadeOut = k < 0.72 ? 1 : Math.max(0, 1 - (k - 0.72) / 0.28);
        if (mf.kind === 'barrier') {
          const openIn = k < 0.14 ? k / 0.14 : 1;
          const sc = 0.38 + 0.62 * (1 - Math.pow(1 - openIn, 3)) + Math.sin(k * Math.PI * 3) * 0.03;
          f.m.scale.set(sc, sc, sc);
          if (mf.plates) {
            mf.plates.rotation.y += mf.spin * dt;
            mf.plates.position.y = 0.46 + Math.sin(k * Math.PI * 4) * 0.045;
          }
          if (mf.pillars) {
            mf.pillars.rotation.y -= mf.spin * 0.55 * dt;
            const pScaleY = 0.6 + 0.4 * openIn;
            mf.pillars.scale.set(1, Math.max(0.001, pScaleY * fadeOut), 1);
          }
          if (mf.sigil) {
            mf.sigil.rotation.y += mf.spin * 0.7 * dt;
          }
          const bOp = (k < 0.14 ? openIn : 1) * fadeOut;
          f.m.traverse((ch) => {
            const mesh = ch as THREE.Mesh;
            if (mesh.isMesh && mesh.material) {
              (mesh.material as THREE.MeshBasicMaterial).opacity = Math.max(0, 0.85 * bOp);
            }
          });
        } else if (mf.kind === 'deflect') {
          const sc = mf.baseScale + ease * mf.grow;
          f.m.scale.setScalar(sc);
          if (mf.plates) {
            mf.plates.rotation.z += mf.spin * dt;
          }
          if (mf.spears) {
            for (const sp of mf.spears) {
              sp.mesh.position.x += sp.dx * sp.speed * dt;
              sp.mesh.position.z += sp.dz * sp.speed * dt;
              sp.mesh.position.y += 0.35 * dt;
            }
          }
          const dOp = Math.pow(Math.max(0, 1 - k), 1.55);
          f.m.traverse((ch) => {
            const mesh = ch as THREE.Mesh;
            if (mesh.isMesh && mesh.material) {
              (mesh.material as THREE.MeshBasicMaterial).opacity = 0.94 * dOp;
            }
          });
        } else if (mf.kind === 'shatter') {
          const sc = mf.baseScale + ease * mf.grow;
          f.m.scale.setScalar(sc);
          if (mf.plates) {
            mf.plates.rotation.y += mf.spin * dt;
            mf.plates.rotation.x += mf.spin * 0.45 * dt;
          }
          const sOp = Math.pow(Math.max(0, 1 - k), 1.35);
          f.m.traverse((ch) => {
            const mesh = ch as THREE.Mesh;
            if (mesh.isMesh && mesh.material) {
              (mesh.material as THREE.MeshBasicMaterial).opacity = 0.96 * sOp;
            }
          });
        } else if (mf.kind === 'starSigil') {
          const sc = mf.baseScale + ease * mf.grow;
          f.m.scale.set(sc, 1, sc);
          if (mf.sigil) mf.sigil.rotation.y += mf.spin * dt;
          const stOp = mf.maxOp * Math.pow(Math.max(0, 1 - k), 1.65);
          f.m.traverse((ch) => {
            const mesh = ch as THREE.Mesh;
            if (mesh.isMesh && mesh.material) {
              (mesh.material as THREE.MeshBasicMaterial).opacity = stOp;
            }
          });
        } else if (mf.kind === 'ultimateAura') {
          const openIn = k < 0.15 ? 1 - Math.pow(1 - k / 0.15, 3) : 1;
          const fadeClean = k > 0.7 ? Math.pow(Math.max(0, 1 - (k - 0.7) / 0.3), 1.45) : 1;
          const envOp = openIn * fadeClean;
          const xzPulse = (0.42 + 0.58 * openIn) * (1 + Math.sin(k * Math.PI * 5) * 0.045) * (k > 0.76 ? 0.35 + 0.65 * fadeClean : 1);
          const yRise = (0.45 + 0.55 * openIn) * (1 + Math.sin(k * Math.PI) * mf.grow);
          f.m.scale.set(xzPulse, yRise, xzPulse);
          if (mf.sheath) {
            mf.sheath.rotation.y += mf.spin * 0.65 * dt;
          }
          if (mf.blades) {
            mf.blades.rotation.y -= mf.spin * dt;
            mf.blades.position.y = Math.sin(k * Math.PI * 4) * 0.06;
          }
          if (mf.seals) {
            mf.seals.rotation.y += mf.spin * 1.15 * dt;
            mf.seals.rotation.z = Math.sin(k * Math.PI * 2) * 0.18;
          }
          if (mf.sigil) {
            mf.sigil.rotation.y += mf.spin * 0.8 * dt;
            const sSc = 0.65 + 0.35 * openIn + 0.18 * ease;
            mf.sigil.scale.set(sSc, 1, sSc);
          }
          f.m.traverse((ch) => {
            const mesh = ch as THREE.Mesh;
            if (mesh.isMesh && mesh.material) {
              const mat = mesh.material as THREE.MeshBasicMaterial;
              const baseOp = typeof mat.userData?.baseOp === 'number' ? mat.userData.baseOp : 0.75;
              mat.opacity = baseOp * envOp;
            }
          });
        } else {
          // skillBurst
          const op = k < 0.1 ? k / 0.1 : Math.pow(Math.max(0, 1 - (k - 0.1) / 0.9), 1.55);
          if (mf.pillars) {
            const thin = Math.max(0.14, 1 - ease * 0.86);
            mf.pillars.scale.set(thin * 1.15, 0.72 + ease * 0.55, thin * 1.15);
            mf.pillars.rotation.y += mf.spin * 0.9 * dt;
          }
          if (mf.sigil) {
            const sc = mf.baseScale + ease * mf.grow;
            mf.sigil.scale.set(sc, 1, sc);
            mf.sigil.rotation.y -= mf.spin * 0.55 * dt;
          }
          if (mf.spears) {
            for (const sp of mf.spears) {
              sp.mesh.position.x += sp.dx * sp.speed * dt;
              sp.mesh.position.z += sp.dz * sp.speed * dt;
              sp.mesh.position.y += 1.65 * dt;
            }
          }
          f.m.traverse((ch) => {
            const mesh = ch as THREE.Mesh;
            if (mesh.isMesh && mesh.material) {
              (mesh.material as THREE.MeshBasicMaterial).opacity = 0.92 * Math.max(0, op);
            }
          });
        }
      } else if (f.eternalFx) {
        const ef = f.eternalFx;
        const ease = 1 - Math.pow(1 - k, 3);
        if (ef.kind === 'spawn') {
          const openIn = k < 0.2 ? k / 0.2 : 1;
          const fadeOut = k > 0.65 ? Math.max(0, 1 - (k - 0.65) / 0.35) : 1;
          const envOp = openIn * fadeOut;
          if (ef.sigil) {
            const sSc = 1.24 - 0.32 * ease;
            ef.sigil.scale.set(sSc, 1, sSc);
            ef.sigil.rotation.y += ef.spin * dt;
          }
          if (ef.pillars) {
            const pRad = 1.15 - 0.62 * ease;
            const pHeight = k < 0.35 ? 0.35 + (k / 0.35) * 0.78 : Math.max(0.12, 1.13 - ((k - 0.35) / 0.65) * 0.95);
            ef.pillars.scale.set(pRad, pHeight, pRad);
            ef.pillars.rotation.y -= ef.spin * 0.85 * dt;
          }
          f.m.traverse((ch) => {
            const mesh = ch as THREE.Mesh;
            if (mesh.isMesh && mesh.material) {
              const mat = mesh.material as THREE.MeshBasicMaterial;
              const baseOp = typeof mat.userData?.baseOp === 'number' ? mat.userData.baseOp : 0.78;
              mat.opacity = baseOp * envOp;
            }
          });
        } else if (ef.kind === 'vanish') {
          const fade = k < 0.12 ? k / 0.12 : Math.pow(Math.max(0, 1 - (k - 0.12) / 0.88), 1.45);
          if (ef.rings) {
            const rSc = 1.0 - 0.56 * ease;
            ef.rings.scale.set(rSc, 1, rSc);
            ef.rings.position.y = 0.08 + ease * 0.42;
            ef.rings.rotation.y += ef.spin * dt;
          }
          if (ef.sigil) {
            const sSc = 1.0 - 0.68 * ease;
            ef.sigil.scale.set(sSc, 1 + 0.3 * ease, sSc);
            ef.sigil.position.y = 0.34 + ease * 0.48;
            ef.sigil.rotation.y -= ef.spin * 1.15 * dt;
          }
          f.m.traverse((ch) => {
            const mesh = ch as THREE.Mesh;
            if (mesh.isMesh && mesh.material) {
              const mat = mesh.material as THREE.MeshBasicMaterial;
              const baseOp = typeof mat.userData?.baseOp === 'number' ? mat.userData.baseOp : 0.58;
              mat.opacity = baseOp * fade;
            }
          });
        } else {
          // slain: explosive outward star + upward soul pillar + flying shards
          const fade = k < 0.1 ? k / 0.1 : Math.pow(Math.max(0, 1 - (k - 0.1) / 0.9), 1.4);
          if (ef.sigil) {
            const sSc = ef.baseScale + ease * 1.35;
            ef.sigil.scale.set(sSc, 1, sSc);
            ef.sigil.rotation.y += ef.spin * 0.45 * dt;
          }
          if (ef.pillars) {
            const thin = Math.max(0.1, 1 - ease * 0.88);
            ef.pillars.scale.set(thin * 1.15, 0.7 + ease * 0.85, thin * 1.15);
            ef.pillars.rotation.y -= ef.spin * dt;
          }
          if (ef.shards) {
            for (const sh of ef.shards) {
              sh.mesh.position.x += sh.dx * sh.speed * dt;
              sh.mesh.position.y += sh.dy * sh.speed * dt;
              sh.mesh.position.z += sh.dz * sh.speed * dt;
              sh.dy -= 4.2 * dt;
              sh.mesh.rotation.x += sh.spin * dt;
              sh.mesh.rotation.z += sh.spin * 0.6 * dt;
            }
          }
          f.m.traverse((ch) => {
            const mesh = ch as THREE.Mesh;
            if (mesh.isMesh && mesh.material) {
              const mat = mesh.material as THREE.MeshBasicMaterial;
              const baseOp = typeof mat.userData?.baseOp === 'number' ? mat.userData.baseOp : 0.88;
              mat.opacity = baseOp * fade;
            }
          });
        }
      } else if (f.flashPulse) {
        const m = f.m as THREE.Mesh;
        const fp = f.flashPulse;
        const scCurve =
          k < fp.peakK
            ? 0.42 + 0.58 * (k / fp.peakK)
            : Math.max(0.1, 1 - Math.pow((k - fp.peakK) / (1 - fp.peakK), 1.35) * 0.88);
        m.scale.setScalar(fp.baseScale * scCurve);
        (m.material as THREE.Material & { opacity: number }).opacity = 0.94 * Math.pow(Math.max(0, 1 - k), 1.6);
      } else if (f.disposeGroup) {
        const fadeWin = Math.min(0.65, f.l);
        if (f.t < fadeWin) {
          const fade = Math.max(0, f.t / Math.max(0.01, fadeWin));
          f.m.traverse((ch) => {
            const mesh = ch as THREE.Mesh;
            if (mesh.isMesh && mesh.material) {
              const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
              mats.forEach((mat) => {
                if (!mat.transparent) mat.transparent = true;
                const baseOp = typeof mat.userData?.baseOp === 'number' ? mat.userData.baseOp : mesh === f.mt ? 0.36 : 1;
                mat.opacity = fade * baseOp;
              });
            }
          });
        }
      } else if (f.line) {
        const ln = f.m as THREE.Line;
        const mat = ln.material as THREE.LineBasicMaterial;
        if (mat) {
          mat.opacity = Math.pow(Math.max(0, 1 - k), 1.4);
        }
      } else if (f.bossUltFx) {
        const bu = f.bossUltFx;
        const ease = 1 - Math.pow(1 - k, 3);
        if (bu.kind === 'charge') {
          const openIn = k < 0.2 ? k / 0.2 : 1;
          const closeOut = k > 0.84 ? Math.max(0, 1 - (k - 0.84) / 0.16) : 1;
          const envOp = openIn * closeOut;
          if (bu.sigil) {
            bu.sigil.rotation.y += bu.spin * (0.8 + k * 0.9) * dt;
            const sSc = 0.65 + 0.42 * openIn;
            bu.sigil.scale.set(sSc, 1, sSc);
          }
          if (bu.ringOuter) {
            const rSc = 1.18 - 0.36 * ease;
            bu.ringOuter.scale.set(rSc, rSc, 1);
          }
          if (bu.ring) {
            const irSc = 0.72 + Math.sin(k * Math.PI * 4) * 0.08 + k * 0.25;
            bu.ring.scale.set(irSc, irSc, 1);
          }
          if (bu.beams) {
            const bRad = 1.15 - 0.65 * ease;
            bu.beams.scale.set(bRad, 0.5 + 0.75 * ease, bRad);
            bu.beams.rotation.y -= bu.spin * 0.8 * dt;
          }
          if (bu.core) {
            const cSc = 0.45 + ease * 1.15;
            bu.core.scale.setScalar(cSc);
            bu.core.rotation.y += bu.spin * 1.4 * dt;
            bu.core.rotation.x += bu.spin * 0.5 * dt;
          }
          f.m.traverse((ch) => {
            const mesh = ch as THREE.Mesh;
            if (mesh.isMesh && mesh.material) {
              const mat = mesh.material as THREE.MeshBasicMaterial;
              const baseOp = typeof mat.userData?.baseOp === 'number' ? mat.userData.baseOp : 0.8;
              mat.opacity = baseOp * envOp;
            }
          });
        } else {
          // release
          const fade = k < 0.1 ? k / 0.1 : Math.pow(Math.max(0, 1 - (k - 0.1) / 0.9), 1.45);
          if (bu.ringOuter) {
            const sc = 0.55 + ease * 1.85;
            bu.ringOuter.scale.set(sc, sc, 1);
          }
          if (bu.ring) {
            const sc = 0.45 + ease * 1.45;
            bu.ring.scale.set(sc, sc, 1);
          }
          if (bu.sigil) {
            const sc = 0.5 + ease * 0.95;
            bu.sigil.scale.set(sc, 1, sc);
            bu.sigil.rotation.y += bu.spin * 0.35 * dt;
          }
          if (bu.beams) {
            const thin = Math.max(0.12, 1.15 - ease * 1.02);
            bu.beams.scale.set(thin, 0.75 + ease * 0.52, thin);
            bu.beams.rotation.y += bu.spin * 0.7 * dt;
          }
          if (bu.bolts) {
            bu.bolts.rotation.y += bu.spin * (bu.zType === 1 ? 1.4 : 0.45) * dt;
            if (bu.zType === 1) {
              const vSc = 0.75 + ease * 0.85;
              bu.bolts.scale.set(vSc, 0.85 + ease * 0.45, vSc);
            } else if (bu.zType === 3) {
              bu.bolts.position.y = -ease * 0.65 * bu.baseScale;
            }
          }
          if (bu.spikes) {
            for (const sp of bu.spikes) {
              sp.mesh.position.x += sp.dx * sp.speed * dt;
              sp.mesh.position.z += sp.dz * sp.speed * dt;
              const rise = k < 0.25 ? k / 0.25 : 1;
              sp.mesh.scale.set(1.05 - k * 0.35, 0.2 + sp.targetScaleY * rise, 1.05 - k * 0.35);
              sp.mesh.position.y = sp.baseY * (0.25 + 0.75 * rise);
            }
          }
          if (bu.blades) {
            for (const bl of bu.blades) {
              bl.mesh.position.x += bl.dx * bl.speed * dt;
              bl.mesh.position.z += bl.dz * bl.speed * dt;
              bl.mesh.rotation.y += bl.spin * dt;
            }
          }
          f.m.traverse((ch) => {
            const mesh = ch as THREE.Mesh;
            if (mesh.isMesh && mesh.material) {
              const mat = mesh.material as THREE.MeshBasicMaterial;
              const baseOp = typeof mat.userData?.baseOp === 'number' ? mat.userData.baseOp : 0.85;
              mat.opacity = baseOp * Math.max(0, fade);
            }
          });
        }
      } else if (f.cultBurst) {
        const cb = f.cultBurst;
        const ease = 1 - Math.pow(1 - k, 3);
        const fadeOut = k > 0.24 ? Math.pow(Math.max(0, 1 - (k - 0.24) / 0.76), 1.45) : 1;
        const fadeIn = Math.min(1, k / 0.12);
        const envOp = fadeIn * fadeOut;

        const sealSc = cb.baseScale * (0.42 + ease * 0.92);
        cb.groundSeal.scale.setScalar(sealSc);
        cb.groundSeal.rotation.z += cb.spin * dt;
        (cb.groundSeal.material as THREE.MeshBasicMaterial).opacity = 0.88 * envOp;

        const haloSc = cb.baseScale * (0.48 + ease * 0.74);
        cb.riseHalo.scale.setScalar(haloSc);
        cb.riseHalo.position.y = 0.12 + ease * (cb.isGrand ? 2.1 : 1.55);
        cb.riseHalo.rotation.z -= cb.spin * 1.4 * dt;
        (cb.riseHalo.material as THREE.MeshBasicMaterial).opacity = 0.84 * envOp;

        const pillarThin = Math.max(0.28, 1 - ease * 0.56);
        cb.pillar.scale.set(cb.baseScale * pillarThin, 0.7 + ease * 0.55, cb.baseScale * pillarThin);
        cb.pillar.position.y = 1.9 * (0.7 + ease * 0.55);
        cb.pillar.rotation.y += cb.spin * 0.7 * dt;
        (cb.pillar.material as THREE.MeshBasicMaterial).opacity = (cb.isGrand ? 0.58 : 0.44) * envOp;

        cb.innerPillar.scale.set(cb.baseScale * Math.max(0.22, 1 - ease * 0.7), 0.75 + ease * 0.65, cb.baseScale * Math.max(0.22, 1 - ease * 0.7));
        cb.innerPillar.position.y = 2.2 * (0.75 + ease * 0.65);
        (cb.innerPillar.material as THREE.MeshBasicMaterial).opacity = 0.78 * envOp;

        for (let pi = 0; pi < cb.petals.length; pi++) {
          const pt = cb.petals[pi];
          pt.mesh.position.x += pt.dx * pt.speed * (1 - k * 0.55) * dt;
          pt.mesh.position.z += pt.dz * pt.speed * (1 - k * 0.55) * dt;
          pt.mesh.position.y = pt.baseY + ease * (cb.isGrand ? 1.85 : 1.25);
          pt.mesh.rotation.z += 2.2 * dt;
          (pt.mesh.material as THREE.MeshBasicMaterial).opacity = 0.88 * envOp;
        }
      } else if (f.summonedWeaponFx) {
        const swf = f.summonedWeaponFx;
        const sc = swf.baseScale;
        const ease = 1 - Math.pow(1 - k, 3);
        const fadeIn = Math.min(1, k / 0.12);
        const fadeOut = k > 0.72 ? Math.pow(Math.max(0, 1 - (k - 0.72) / 0.28), 1.45) : 1;
        const envOp = fadeIn * fadeOut;

        if (swf.halo) {
          swf.halo.rotation.y += 2.6 * dt;
          const hSc = 0.56 + ease * 0.64;
          swf.halo.scale.set(hSc, 1, hSc);
        }

        if (swf.pillar) {
          const thin = Math.max(0.24, 0.96 - ease * 0.72);
          swf.pillar.scale.set(thin, 0.72 + ease * 0.42, thin);
          swf.pillar.rotation.y -= 1.8 * dt;
        }

        if (swf.ln === 0) {
          // Plunge colossal celestial sword smoothly to ground impact
          const drop = k < 0.34 ? Math.pow(k / 0.34, 2.2) : 1;
          swf.primary.position.y = (3.4 - drop * 3.1) * sc;
          swf.primary.rotation.y += 1.6 * dt;
        } else if (swf.ln === 1) {
          const slam = k < 0.28 ? Math.pow(k / 0.28, 2) : 1;
          swf.primary.position.y = (1.8 - slam * 0.72) * sc;
          swf.primary.scale.setScalar(0.74 + 0.36 * ease);
          if (swf.secondary) {
            swf.secondary.rotation.y -= 2.1 * dt;
            const dSc = 0.65 + ease * 0.55;
            swf.secondary.scale.set(dSc, 0.75 + 0.35 * ease, dSc);
          }
        } else if (swf.ln === 2) {
          swf.primary.position.y = (2.25 - ease * 0.92) * sc;
          swf.primary.rotation.y += 3.2 * dt;
          if (swf.secondary) {
            swf.secondary.rotation.y -= 3.8 * dt;
            swf.secondary.rotation.z = Math.sin(k * Math.PI * 2) * 0.22;
          }
        } else if (swf.ln === 3) {
          swf.primary.rotation.y += 2.4 * dt;
          swf.primary.position.y = (2.1 + Math.sin(k * Math.PI * 2) * 0.14) * sc;
        } else if (swf.ln === 4 || swf.ln === 5) {
          swf.primary.rotation.y += 2.5 * dt;
          if (swf.secondary) swf.secondary.rotation.y -= 4.2 * dt;
        } else if (swf.ln === 6) {
          // Overhead titanic greatsword cleave arc
          const cleaveT = Math.min(1, k / 0.4);
          const cleaveEase = 1 - Math.pow(1 - cleaveT, 3);
          swf.primary.rotation.x = -1.48 + cleaveEase * 1.78;
        } else if (swf.ln === 7 || swf.ln === 10) {
          // Forward piercing dragon spear / tiger claw lunge
          const lunge = Math.min(1, k / 0.36);
          const lungeEase = 1 - Math.pow(1 - lunge, 3);
          swf.primary.position.z = (-1.6 + lungeEase * 2.25) * sc;
          if (swf.ln === 7) swf.primary.rotation.z += 5.8 * dt;
        } else if (swf.ln === 8) {
          swf.primary.rotation.y += 4.6 * dt;
          swf.primary.scale.setScalar(0.68 + ease * 0.62);
        } else if (swf.ln === 9) {
          // Heavy Daoist Bell descent slam + expanding golden shock dome
          const drop = Math.min(1, k / 0.34);
          const dropEase = Math.pow(drop, 2.2);
          swf.primary.position.y = (2.85 - dropEase * 2.55) * sc;
          swf.primary.rotation.y += 1.4 * dt;
          if (swf.secondary) {
            const dSc = 0.45 + ease * 1.25;
            swf.secondary.scale.set(dSc, 1.1 - ease * 0.35, dSc);
            swf.secondary.rotation.y += 2.4 * dt;
          }
        } else if (swf.ln === 12) {
          // Twin Hulk Spirit Fists bounce-slam onto the ground seal!
          const slamT = Math.min(1, k / 0.32);
          const slamEase = Math.pow(slamT, 2.1);
          const bounce = k > 0.32 ? Math.abs(Math.sin((k - 0.32) * 14)) * 0.22 * (1 - k) : 0;
          swf.primary.position.y = (2.65 - slamEase * 2.2 + bounce) * sc;
          swf.primary.scale.setScalar(0.88 + ease * 0.32);
        } else {
          // Eclipse shadow ring spin
          swf.primary.rotation.z += 4.2 * dt;
          swf.primary.scale.setScalar(0.68 + ease * 0.66);
        }

        if (swf.subs) {
          for (const sub of swf.subs) {
            if (swf.ln === 0 || swf.ln === 4) {
              sub.mesh.position.y += sub.dy * sc * dt * 1.45;
              sub.mesh.rotation.y += sub.spin * dt;
            } else if (swf.ln === 2) {
              const ang = sub.phase + k * 4.4;
              const rad = (1.08 - 0.22 * ease) * sc;
              sub.mesh.position.set(
                Math.sin(ang) * rad,
                (1.25 + Math.sin(k * Math.PI * 2 + sub.phase) * 0.22) * sc,
                Math.cos(ang) * rad
              );
              sub.mesh.rotation.y += sub.spin * dt;
            } else if (swf.ln === 7 || swf.ln === 10) {
              sub.mesh.position.z += sub.dz * sc * dt * 0.95;
              sub.mesh.rotation.z += sub.spin * dt;
            } else if (swf.ln === 11) {
              const hitIn = Math.min(1, k / 0.44);
              const r = Math.max(0.16, 1.38 * (1 - hitIn * 0.86)) * sc;
              sub.mesh.position.set(
                Math.sin(sub.phase) * r,
                (1.08 - hitIn * 0.32) * sc,
                Math.cos(sub.phase) * r
              );
              sub.mesh.rotation.z += sub.spin * dt;
            } else if (swf.ln === 12) {
              const ang = sub.phase + k * 3.4;
              const rad = (0.92 + ease * 0.56) * sc;
              sub.mesh.position.set(Math.sin(ang) * rad, (0.36 + ease * 1.15) * sc, Math.cos(ang) * rad);
              sub.mesh.rotation.y += sub.spin * dt;
            } else if (sub.spin !== 0) {
              sub.mesh.rotation.y += sub.spin * dt;
            }
          }
        }

        f.m.traverse((ch) => {
          const mesh = ch as THREE.Mesh;
          if (mesh.isMesh && mesh.material) {
            const mat = mesh.material as THREE.MeshBasicMaterial;
            const baseOp = typeof mat.userData?.baseOp === 'number' ? mat.userData.baseOp : 0.84;
            mat.opacity = baseOp * envOp;
          }
        });
      } else if (f.skillSigFx) {
        const sf = f.skillSigFx;
        const ease = 1 - Math.pow(1 - k, 3);
        const fadeIn = Math.min(1, k / 0.14);
        const fadeOut = k > 0.62 ? Math.pow(Math.max(0, 1 - (k - 0.62) / 0.38), 1.45) : 1;
        const envOp = fadeIn * fadeOut;

        if (sf.ring) {
          if (sf.spinRing) {
            sf.ring.rotation.y += (sf.slot === 's2' ? 2.4 : 1.5) * dt;
            const rSc = 0.72 + ease * (sf.slot === 's2' ? 0.56 : 0.42);
            sf.ring.scale.set(rSc, 1, rSc);
          } else {
            const rSc = 0.82 + ease * 0.28;
            sf.ring.scale.set(rSc, rSc, 1);
          }
        }

        for (let i = 0; i < sf.subs.length; i++) {
          const s = sf.subs[i];
          const localK = Math.min(1, Math.max(0, (k - s.phase * 0.08) / Math.max(0.25, 1 - s.phase * 0.08)));
          const localEase = 1 - Math.pow(1 - localK, 3);
          if (s.kind === 'lunge') {
            s.mesh.position.z = s.baseZ + localEase * s.travel;
            if (s.spin !== 0) s.mesh.rotation.y += s.spin * dt;
          } else if (s.kind === 'drop') {
            const dropEase = Math.pow(localK, 2.0);
            s.mesh.position.y = s.baseY - dropEase * s.travel;
            if (s.spin !== 0) s.mesh.rotation.y += s.spin * dt;
          } else if (s.kind === 'rise') {
            s.mesh.position.y = s.baseY + localEase * s.travel;
            if (s.spin !== 0) s.mesh.rotation.y += s.spin * dt;
          } else if (s.kind === 'erupt') {
            const eruptK = Math.min(1, localK / 0.38);
            const eruptEase = 1 - Math.pow(1 - eruptK, 3);
            const scMul = 0.38 + eruptEase * 0.76;
            s.mesh.position.y = s.baseY + eruptEase * s.travel;
            s.mesh.scale.set(s.bsx * scMul, s.bsy * scMul, s.bsz * scMul);
          } else if (s.kind === 'snapIn') {
            const snapT = Math.min(1, localK / 0.58);
            const snapEase = 1 - Math.pow(1 - snapT, 2.6);
            const curR = Math.max(0.14, s.rad - snapEase * s.travel);
            const ang = s.phase + k * (s.spin * 0.9);
            s.mesh.position.set(Math.sin(ang) * curR, s.baseY, Math.cos(ang) * curR);
            s.mesh.rotation.y = ang;
          } else if (s.kind === 'orbit') {
            const ang = s.phase + k * s.spin;
            const curR = s.rad * (0.86 + localEase * 0.24);
            s.mesh.position.set(Math.sin(ang) * curR, s.baseY + localEase * s.travel, Math.cos(ang) * curR);
            s.mesh.rotation.y = ang + Math.PI * 0.35;
          }
        }

        f.m.traverse((ch) => {
          const mesh = ch as THREE.Mesh;
          if (mesh.isMesh && mesh.material) {
            const mat = mesh.material as THREE.MeshBasicMaterial;
            const baseOp = typeof mat.userData?.baseOp === 'number' ? mat.userData.baseOp : 0.85;
            mat.opacity = baseOp * envOp;
          }
        });
      } else {
        const m = f.m as THREE.Mesh;
        const ease = 1 - Math.pow(1 - k, 4);
        const mat = m.material as THREE.Material & { opacity: number };
        const isRing = (m.geometry as THREE.BufferGeometry)?.type === 'RingGeometry';
        if (isRing) {
          m.scale.setScalar((f.s || 1) * (0.18 + 0.82 * ease));
          mat.opacity = 0.86 * (1 - k) * (1 - k);
        } else {
          m.scale.setScalar((f.s || 1) * (0.32 + 0.68 * ease));
          mat.opacity = 0.9 * (1 - k) * (1 - k);
        }
      }
      if (f.t <= 0) {
        this.scene.remove(f.m);
        if (f.disposeGroup || f.rift || f.arc || f.bolt || f.thrust || f.beam || f.martialFx || f.eternalFx || f.bossUltFx || f.cultBurst || f.summonedWeaponFx || f.skillSigFx || f.m.children.length > 0) {
          this.disposeObjectTree(f.m);
        } else {
          const o = (f.mt || f.m) as THREE.Mesh;
          this.recycleOrDisposeMesh(o);
        }
        return false;
      }
      return true;
    });

    for (let i = 0; i < deferredBoltImpacts.length; i++) {
      const imp = deferredBoltImpacts[i];
      this.hitImpact(imp.x, imp.y, imp.z, imp.c, 0.74, imp.yaw);
    }

    for (let i = this.ps.length - 1; i >= 0; i--) {
      const q = this.ps[i];
      const m = q.m;
      if (!Number.isFinite(q.l) || q.l <= 0) {
        this.scene.remove(m);
        this.recycleOrDisposeMesh(m);
        this.ps.splice(i, 1);
        continue;
      }
      q.l -= dt;
      const g = q.grav ?? 12;
      q.vy -= g * dt;
      if (q.drag) {
        const damp = Math.exp(-q.drag * dt);
        q.vx *= damp;
        q.vz *= damp;
        if (g <= 2) q.vy *= damp;
      }
      m.position.x += q.vx * dt;
      const fl = q.floor ?? 0.03;
      const ny = m.position.y + q.vy * dt;
      if (ny <= fl) {
        m.position.y = fl;
        q.vy = 0;
        q.vx *= 0.55;
        q.vz *= 0.55;
        // Dissolve ground-settled debris rapidly so zero specks sit on the map
        q.l = Math.min(q.l, 0.08);
      } else {
        m.position.y = ny;
      }
      m.position.z += q.vz * dt;
      const sp = q.spin ?? 10;
      m.rotation.x += dt * sp;
      m.rotation.z += dt * (sp * 0.75);
      if (q.baseOp != null && q.maxL) {
        const frac = Math.max(0, Math.min(1, q.l / q.maxL));
        (m.material as THREE.Material & { opacity: number }).opacity = q.baseOp * frac;
      }
      const fadeSpan = q.maxL ? Math.min(0.16, q.maxL * 0.34) : 0.14;
      if (q.l < fadeSpan) {
        m.scale.multiplyScalar(Math.max(0, 1 - dt * 13));
      }
      if (q.l <= 0) {
        this.scene.remove(m);
        this.recycleOrDisposeMesh(m);
        this.ps.splice(i, 1);
      }
    }
  }

  public clear(): void {
    for (const f of this.fx) {
      this.scene.remove(f.m);
      if (f.disposeGroup || f.rift || f.arc || f.bolt || f.thrust || f.beam || f.martialFx || f.eternalFx || f.bossUltFx || f.cultBurst || f.summonedWeaponFx || f.skillSigFx || f.m.children.length > 0) {
        this.disposeObjectTree(f.m);
      } else {
        const o = (f.mt || f.m) as THREE.Mesh;
        this.recycleOrDisposeMesh(o);
      }
    }
    this.fx = [];
    for (const q of this.ps) {
      this.scene.remove(q.m);
      this.recycleOrDisposeMesh(q.m);
    }
    this.ps = [];
    for (const zObj of this.gimmickZones.values()) {
      this.scene.remove(zObj.grp);
      this.disposeObjectTree(zObj.grp);
    }
    this.gimmickZones.clear();
    for (const c of this.gimmickCompanions.values()) {
      this.scene.remove(c.grp);
      this.disposeObjectTree(c.grp);
    }
    this.gimmickCompanions.clear();
  }
}
