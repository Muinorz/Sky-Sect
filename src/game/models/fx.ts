import * as THREE from 'three';
import { gBox, gCyl, gIco, gTorus, grp, mkMesh, pbrMat } from '../materials';

const rnd = (a: number, b: number) => a + Math.random() * (b - a);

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
  };
  beam?: {
    r: number;
    h: number;
  };
  slash?: {
    spin: number;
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

export class FxSystem {
  public fx: FxItem[] = [];
  public ps: ParticleItem[] = [];
  private scene: THREE.Scene;
  private boxGeo = gBox(1, 1, 1);
  private sphGeo = gIco(1, 0);
  private cylGeo = gCyl(0.5, 0.5, 1, 6);
  private octGeo = new THREE.OctahedronGeometry(1, 0);

  constructor(scene: THREE.Scene) {
    this.scene = scene;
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
    if (this.ps.length >= 190) return null;
    const op = opts?.opacity;
    const mat =
      op != null && op < 1
        ? new THREE.MeshBasicMaterial({
            color: c,
            transparent: true,
            opacity: op,
            depthWrite: false,
          })
        : pbrMat(c, em, {
            roughness: opts?.roughness ?? 0.55,
            metalness: opts?.metalness ?? 0.08,
            unique: true,
          });
    const m = new THREE.Mesh(geo, mat);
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
    const count = Math.min(n, 10);
    const speed = v * 1.18;
    const baseSz = Math.min(sz, 0.068) * 0.78;
    for (let i = 0; i < count && this.ps.length < 175; i++) {
      const s = baseSz * rnd(0.58, 1.25);
      const ang = rnd(0, Math.PI * 2);
      const hSpd = speed * rnd(0.45, 1.15);
      this.spawnParticle(
        this.octGeo,
        x + rnd(-0.03, 0.03),
        y + rnd(-0.02, 0.04),
        z + rnd(-0.03, 0.03),
        i % 3 === 0 ? 0xfff4d2 : c,
        c,
        s * 0.64,
        s * 1.32,
        s * 0.64,
        Math.cos(ang) * hSpd,
        rnd(speed * 0.35, speed * 1.25),
        Math.sin(ang) * hSpd,
        rnd(0.18, 0.34),
        { opacity: 0.94, grav: 11.5, drag: 5.6, spin: 13 }
      );
    }
  }

  public hitImpact(x: number, y: number, z: number, c: number, power = 1, yaw = 0): void {
    const pw = Math.max(0.55, Math.min(1.45, power));
    if (this.fx.length < 102) {
      this.flash(x, y, z, 0xfff6dc, 0.16 * pw, 0.085, this.octGeo);
      this.flash(x, y, z, c, 0.26 * pw, 0.115, this.sphGeo);
      this.softRing(x, y, z, c, 0.10 * pw, 2.25 * pw, 0.145, 0.66, -Math.PI * 0.36, yaw);
    }
    const nSparks = Math.round(4 + pw * 2);
    const spd = 1.65 * pw;
    for (let i = 0; i < nSparks && this.ps.length < 175; i++) {
      const ang = yaw + (i / nSparks) * Math.PI * 2 + rnd(-0.28, 0.28);
      const hSpd = spd * rnd(0.55, 1.18);
      const s = 0.024 * pw * rnd(0.7, 1.2);
      this.spawnParticle(
        this.octGeo,
        x,
        y,
        z,
        i % 2 === 0 ? 0xfff6d8 : c,
        c,
        s * 0.58,
        s * 1.5,
        s * 0.58,
        Math.sin(ang) * hSpd,
        rnd(spd * 0.25, spd * 0.95),
        Math.cos(ang) * hSpd,
        rnd(0.15, 0.26),
        { opacity: 0.96, grav: 12.2, drag: 6.4, spin: 14 }
      );
    }
  }

  private softRing(x: number, y: number, z: number, c: number, startScale: number, grow: number, dur: number, maxOp: number, tiltX = -Math.PI / 2, tiltZ = 0): void {
    if (this.fx.length > 105) return;
    const ring = new THREE.Mesh(
      new THREE.RingGeometry(0.66, 0.96, 16),
      new THREE.MeshBasicMaterial({
        color: c,
        transparent: true,
        opacity: maxOp,
        side: THREE.DoubleSide,
        depthWrite: false,
        polygonOffset: true,
        polygonOffsetFactor: -2,
        polygonOffsetUnits: -2,
      })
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
        spin: 0.9,
      },
    });
  }

  public waterScoopFx(x: number, y: number, z: number): void {
    // Expanding aqua water ripples on well surface
    this.softRing(x, y, z, 0x9ef0ff, 0.09, 1.85, 0.48, 0.56);
    this.softRing(x, y + 0.01, z, 0xe2fbff, 0.06, 1.5, 0.36, 0.46);
    // Translucent cyan splash droplets arcing up from bucket dip
    for (let i = 0; i < 6; i++) {
      const ang = rnd(0, Math.PI * 2);
      const spd = rnd(0.28, 0.65);
      const s = rnd(0.022, 0.038);
      this.spawnParticle(
        this.sphGeo,
        x + Math.cos(ang) * 0.04,
        y + 0.03,
        z + Math.sin(ang) * 0.04,
        i % 2 === 0 ? 0x62e2ff : 0xdaf9ff,
        0x1896c8,
        s,
        s * 1.15,
        s,
        Math.cos(ang) * spd,
        rnd(0.75, 1.35),
        Math.sin(ang) * spd,
        rnd(0.28, 0.44),
        { opacity: 0.85, grav: 6.8, floor: y, spin: 2 }
      );
    }
    // Delicate rising spirit-spring mist
    for (let i = 0; i < 2; i++) {
      const s = rnd(0.03, 0.048);
      this.spawnParticle(
        this.sphGeo,
        x + rnd(-0.08, 0.08),
        y + 0.05,
        z + rnd(-0.08, 0.08),
        0xc8f6ff,
        0x4ac8f0,
        s,
        s,
        s,
        rnd(-0.12, 0.12),
        rnd(0.45, 0.72),
        rnd(-0.12, 0.12),
        rnd(0.4, 0.58),
        { opacity: 0.42, grav: -0.6, drag: 2.8, spin: 1, floor: y }
      );
    }
  }

  public earthDigFx(x: number, y: number, z: number, awayX = 0, awayZ = 0): void {
    this.softRing(x, 0.045, z, 0xc9a574, 0.1, 1.75, 0.36, 0.3);
    const soilCols = [0x7a502c, 0x946438, 0x5c3a1e, 0xa87846];
    for (let i = 0; i < 6; i++) {
      const ang = rnd(0, Math.PI * 2);
      const spd = rnd(0.35, 0.85);
      const s = rnd(0.03, 0.052);
      const col = soilCols[i % soilCols.length];
      this.spawnParticle(
        i % 2 === 0 ? this.sphGeo : this.boxGeo,
        x + rnd(-0.05, 0.05),
        y + 0.02,
        z + rnd(-0.05, 0.05),
        col,
        0x1a0f06,
        s * rnd(0.9, 1.25),
        s * rnd(0.75, 1.05),
        s * rnd(0.9, 1.2),
        Math.cos(ang) * spd + awayX * 0.25,
        rnd(0.9, 1.65),
        Math.sin(ang) * spd + awayZ * 0.25,
        rnd(0.34, 0.55),
        { roughness: 0.94, metalness: 0, grav: 10.2, spin: 7 }
      );
    }
    for (let i = 0; i < 3; i++) {
      const s = rnd(0.045, 0.072);
      this.spawnParticle(
        this.sphGeo,
        x + rnd(-0.08, 0.08),
        y + 0.04,
        z + rnd(-0.08, 0.08),
        0xcfb082,
        0x44321c,
        s,
        s * 0.75,
        s,
        rnd(-0.28, 0.28),
        rnd(0.28, 0.55),
        rnd(-0.28, 0.28),
        rnd(0.32, 0.48),
        { opacity: 0.38, grav: 0.4, drag: 4.5, spin: 1.2 }
      );
    }
  }

  public woodChopFx(x: number, y: number, z: number, workerX: number, workerZ: number, treeX: number, treeZ: number): void {
    const yaw = Math.atan2(x - workerX, z - workerZ);
    this.slash(x, y, z, yaw, 0xffdf94, 0.55, 0.28, 1.6);
    const chipCols = [0xe4bd7e, 0xc78f4d, 0x85532a];
    for (let i = 0; i < 6; i++) {
      const side = i % 2 === 0 ? 1 : -1;
      const spread = yaw + side * rnd(0.65, 1.7);
      const spd = rnd(0.55, 1.15);
      const s = rnd(0.022, 0.036);
      this.spawnParticle(
        this.boxGeo,
        x,
        y + rnd(-0.03, 0.04),
        z,
        chipCols[i % chipCols.length],
        0x2e1a08,
        s * 1.9,
        s * 0.55,
        s * 0.75,
        Math.sin(spread) * spd,
        rnd(0.7, 1.35),
        Math.cos(spread) * spd,
        rnd(0.34, 0.54),
        { roughness: 0.85, grav: 8.8, spin: 11 }
      );
    }
    // 2 fluttering sage/jade leaves drifting down from the struck canopy
    const leafCols = [0x5ab85c, 0x82d66a, 0x439649];
    for (let i = 0; i < 2; i++) {
      const s = rnd(0.03, 0.044);
      this.spawnParticle(
        this.boxGeo,
        treeX + rnd(-0.22, 0.22),
        rnd(0.66, 0.84),
        treeZ + rnd(-0.22, 0.22),
        leafCols[i % leafCols.length],
        0x154018,
        s * 1.4,
        s * 0.26,
        s * 0.9,
        rnd(-0.32, 0.32),
        rnd(0.05, 0.28),
        rnd(-0.32, 0.32),
        rnd(0.58, 0.85),
        { roughness: 0.75, grav: 1.5, drag: 3.8, spin: 4.5 }
      );
    }
  }

  public stoneMineFx(x: number, y: number, z: number, workerX: number, workerZ: number): void {
    const outYaw = Math.atan2(workerX - x, workerZ - z);
    this.softRing(x, y - 0.04, z, 0x8aeaff, 0.08, 2.0, 0.28, 0.48);
    // Sharp bright metallic & spirit-crystal sparks
    const sparkCols = [0xfff6b0, 0xffffff, 0x72ebff, 0xffd252];
    for (let i = 0; i < 6; i++) {
      const ang = outYaw + rnd(-1.45, 1.45);
      const spd = rnd(0.85, 1.55);
      const s = rnd(0.018, 0.03);
      const col = sparkCols[i % sparkCols.length];
      this.spawnParticle(
        this.octGeo,
        x,
        y,
        z,
        col,
        col,
        s,
        s * 1.35,
        s,
        Math.sin(ang) * spd,
        rnd(0.8, 1.55),
        Math.cos(ang) * spd,
        rnd(0.22, 0.36),
        { roughness: 0.2, metalness: 0.4, grav: 5.5, drag: 2.0, spin: 12 }
      );
    }
    // Angular stone & crystal chips
    const rockCols = [0x888e96, 0x676d75, 0x56d0ee];
    for (let i = 0; i < 4; i++) {
      const ang = rnd(0, Math.PI * 2);
      const spd = rnd(0.42, 0.92);
      const s = rnd(0.026, 0.042);
      this.spawnParticle(
        this.octGeo,
        x + rnd(-0.04, 0.04),
        y,
        z + rnd(-0.04, 0.04),
        rockCols[i % rockCols.length],
        i === 2 ? 0x167492 : 0x101418,
        s * 1.15,
        s * 0.85,
        s,
        Math.sin(ang) * spd,
        rnd(0.7, 1.35),
        Math.cos(ang) * spd,
        rnd(0.32, 0.5),
        { roughness: 0.88, grav: 10.5, spin: 9 }
      );
    }
  }

  public farmTendFx(x: number, y: number, z: number, mode: 'hoe' | 'harvest' | 'fertilize', yaw = 0): void {
    if (mode === 'harvest') {
      this.slash(x, y + 0.04, z, yaw, 0xffe680, 0.16, 0.34, 1.9);
      for (let i = 0; i < 5; i++) {
        const ang = rnd(0, Math.PI * 2);
        const spd = rnd(0.28, 0.7);
        const s = rnd(0.024, 0.038);
        const isGold = i % 2 === 0;
        this.spawnParticle(
          isGold ? this.octGeo : this.boxGeo,
          x + rnd(-0.08, 0.08),
          y,
          z + rnd(-0.08, 0.08),
          isGold ? 0xffe066 : 0x68e080,
          isGold ? 0x806010 : 0x1a5e28,
          isGold ? s : s * 1.4,
          isGold ? s : s * 0.35,
          s,
          Math.cos(ang) * spd,
          rnd(0.45, 0.95),
          Math.sin(ang) * spd,
          rnd(0.35, 0.55),
          { grav: isGold ? 1.8 : 2.6, drag: 3.2, spin: 6 }
        );
      }
      return;
    }

    if (mode === 'fertilize') {
      this.softRing(x, 0.09, z, 0x9ef8b8, 0.14, 1.7, 0.45, 0.32);
      for (let i = 0; i < 5; i++) {
        const ang = rnd(0, Math.PI * 2);
        const spd = rnd(0.18, 0.48);
        const s = rnd(0.022, 0.036);
        const col = i % 3 === 0 ? 0xf6eed6 : i % 3 === 1 ? 0x8ef5a8 : 0xffe884;
        this.spawnParticle(
          this.octGeo,
          x + rnd(-0.18, 0.18),
          y + rnd(0.06, 0.18),
          z + rnd(-0.18, 0.18),
          col,
          i % 3 === 0 ? 0x7a7054 : 0x267a42,
          s,
          s,
          s,
          Math.cos(ang) * spd,
          rnd(0.2, 0.55),
          Math.sin(ang) * spd,
          rnd(0.42, 0.65),
          { opacity: 0.78, grav: 1.4, drag: 3.0, spin: 4, floor: 0.1 }
        );
      }
      return;
    }

    // 'hoe' tending
    this.softRing(x, 0.09, z, 0x82ec9a, 0.1, 1.6, 0.38, 0.28);
    for (let i = 0; i < 3; i++) {
      const ang = rnd(0, Math.PI * 2);
      const spd = rnd(0.24, 0.55);
      const s = rnd(0.024, 0.038);
      this.spawnParticle(
        this.sphGeo,
        x + rnd(-0.06, 0.06),
        y,
        z + rnd(-0.06, 0.06),
        i === 0 ? 0x805630 : 0x6a4424,
        0x1c1006,
        s,
        s * 0.85,
        s,
        Math.cos(ang) * spd,
        rnd(0.55, 1.0),
        Math.sin(ang) * spd,
        rnd(0.3, 0.45),
        { roughness: 0.94, grav: 9.0, spin: 6, floor: 0.09 }
      );
    }
    for (let i = 0; i < 2; i++) {
      const s = rnd(0.02, 0.03);
      this.spawnParticle(
        this.octGeo,
        x + rnd(-0.1, 0.1),
        y + 0.04,
        z + rnd(-0.1, 0.1),
        i === 0 ? 0x86f5a4 : 0xffe880,
        0x2e8244,
        s,
        s,
        s,
        rnd(-0.16, 0.16),
        rnd(0.5, 0.85),
        rnd(-0.16, 0.16),
        rnd(0.4, 0.58),
        { opacity: 0.85, grav: -0.9, drag: 2.5, spin: 5, floor: 0.09 }
      );
    }
  }

  public buildHammerFx(x: number, y: number, z: number): void {
    this.softRing(x, Math.max(0.06, y - 0.06), z, 0xffdc72, 0.08, 1.85, 0.3, 0.34);
    for (let i = 0; i < 4; i++) {
      const ang = rnd(0, Math.PI * 2);
      const spd = rnd(0.55, 1.15);
      const s = rnd(0.018, 0.03);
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
        rnd(0.6, 1.25),
        Math.sin(ang) * spd,
        rnd(0.22, 0.36),
        { roughness: 0.25, metalness: 0.3, grav: 6.2, drag: 2.2, spin: 10 }
      );
    }
    for (let i = 0; i < 3; i++) {
      const ang = rnd(0, Math.PI * 2);
      const spd = rnd(0.28, 0.65);
      const s = rnd(0.022, 0.034);
      this.spawnParticle(
        this.boxGeo,
        x + rnd(-0.04, 0.04),
        y,
        z + rnd(-0.04, 0.04),
        i === 0 ? 0xe6c388 : 0xc79a5b,
        0x36240c,
        s * 1.4,
        s * 0.5,
        s * 0.8,
        Math.cos(ang) * spd,
        rnd(0.35, 0.75),
        Math.sin(ang) * spd,
        rnd(0.32, 0.48),
        { roughness: 0.88, grav: 7.5, spin: 8 }
      );
    }
  }

  public buildCompleteFx(x: number, z: number): void {
    this.wave(x, z, 0xffe08a, 1.15);
    this.softRing(x, 0.24, z, 0xfff2ba, 0.22, 2.2, 0.52, 0.52);
    for (let i = 0; i < 12; i++) {
      const ang = (i / 12) * Math.PI * 2 + rnd(-0.15, 0.15);
      const spd = rnd(0.55, 1.25);
      const s = rnd(0.032, 0.056);
      const col = i % 3 === 0 ? 0xfff0a8 : i % 3 === 1 ? 0xffd24c : 0x9ef6d8;
      this.spawnParticle(
        this.octGeo,
        x + Math.cos(ang) * 0.16,
        0.55,
        z + Math.sin(ang) * 0.16,
        col,
        col,
        s,
        s,
        s,
        Math.cos(ang) * spd,
        rnd(1.0, 1.9),
        Math.sin(ang) * spd,
        rnd(0.48, 0.72),
        { roughness: 0.22, metalness: 0.35, grav: 4.5, drag: 1.6, spin: 7 }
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
    if (this.fx.length > 108) return;
    const g = grp(this.scene, x, y, z);
    g.rotation.y = yaw;
    const clampedR = Math.min(r, 1.08);
    const isFull = sweepRad >= Math.PI * 1.95;
    const startAng = isFull ? 0 : -Math.PI / 2 - sweepRad * 0.5;
    const m = new THREE.Mesh(
      new THREE.RingGeometry(clampedR * 0.73, clampedR, isFull ? 20 : 12, 1, startAng, sweepRad),
      new THREE.MeshBasicMaterial({
        color: c,
        transparent: true,
        opacity: 0.95,
        side: THREE.DoubleSide,
        depthWrite: false,
        polygonOffset: true,
        polygonOffsetFactor: -2,
        polygonOffsetUnits: -2,
      })
    );
    m.rotation.order = 'ZXY';
    m.rotation.x = -Math.PI / 2;
    m.rotation.z = tiltZ;
    m.renderOrder = 4;
    g.scale.setScalar(0.82);
    g.add(m);
    const dur = isFull ? 0.175 : 0.135;
    this.fx.push({
      m: g,
      mt: m,
      l: dur,
      t: dur,
      arc: 1,
      slash: { spin: isFull ? 4.2 : 1.6, baseScale: 0.82 },
    });
  }

  public arc(x: number, y: number, z: number, yaw: number, c: number, vertical: boolean | number, r: number): void {
    this.slash(x, y, z, yaw, c, vertical ? Math.PI * 0.48 : 0.14, r, 2.35);
  }

  public thrust(x: number, y: number, z: number, yaw: number, c: number, len = 0.95, w = 0.068): void {
    if (this.fx.length > 108) return;
    const clampedLen = Math.min(len, 1.18);
    const clampedW = Math.min(w, 0.085) * 0.82;
    const dx = Math.sin(yaw);
    const dz = Math.cos(yaw);
    const x0 = x + dx * (clampedLen * 0.34);
    const z0 = z + dz * (clampedLen * 0.34);
    const m = new THREE.Mesh(
      this.octGeo,
      new THREE.MeshBasicMaterial({
        color: c,
        transparent: true,
        opacity: 0.94,
        depthWrite: false,
      })
    );
    m.position.set(x0, y, z0);
    m.rotation.order = 'YXZ';
    m.rotation.y = yaw;
    m.rotation.x = Math.PI / 2;
    m.scale.set(clampedW, clampedLen * 0.52, clampedW);
    m.castShadow = false;
    m.receiveShadow = false;
    m.renderOrder = 4;
    this.scene.add(m);
    this.fx.push({
      m,
      l: 0.12,
      t: 0.12,
      thrust: {
        x0,
        y0: y,
        z0,
        dx: dx * clampedLen * 0.28,
        dz: dz * clampedLen * 0.28,
        sx: clampedW,
        sy: clampedLen * 0.56,
        sz: clampedW,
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
    hitBurst = true
  ): void {
    if (this.fx.length > 112) return;
    const dx = x1 - x0;
    const dy = y1 - y0;
    const dz = z1 - z0;
    const dist = Math.hypot(dx, dy, dz);
    const effSpeed = Math.max(speed * 1.45, 22);
    const dur = Math.max(0.065, Math.min(0.16, dist / effSpeed));
    const slim = Math.min(sz, 0.095) * 0.58;
    const m = new THREE.Mesh(
      this.octGeo,
      new THREE.MeshBasicMaterial({
        color: c,
        transparent: true,
        opacity: 0.96,
        depthWrite: false,
      })
    );
    m.position.set(x0, y0, z0);
    m.lookAt(x1, y1, z1);
    m.scale.set(slim, slim, Math.max(slim * 3.1, 0.17));
    m.castShadow = false;
    m.receiveShadow = false;
    m.renderOrder = 4;
    this.scene.add(m);
    this.fx.push({
      m,
      l: dur,
      t: dur,
      bolt: { x0, y0, z0, x1, y1, z1, c, hitBurst },
    });
  }

  public beam(x: number, y0: number, z: number, c: number, r = 0.12, h = 2.6, l = 0.22): void {
    if (this.fx.length > 108) return;
    const sleekR = Math.min(r * 0.68, 0.15);
    const sleekH = Math.min(h, 2.75);
    const dur = Math.min(l, 0.23);
    const m = new THREE.Mesh(
      this.cylGeo,
      new THREE.MeshBasicMaterial({
        color: c,
        transparent: true,
        opacity: 0.82,
        depthWrite: false,
      })
    );
    m.position.set(x, y0 + sleekH * 0.5, z);
    m.scale.set(sleekR, sleekH, sleekR);
    m.castShadow = false;
    m.receiveShadow = false;
    m.renderOrder = 4;
    this.scene.add(m);
    this.fx.push({ m, l: dur, t: dur, beam: { r: sleekR, h: sleekH } });
  }

  public wave(x: number, z: number, c: number, r: number, y?: number): void {
    if (this.fx.length > 108) return;
    const isWorldExpand = r >= 5;
    const targetR = isWorldExpand ? r : Math.min(r * 0.72, 1.75);
    const dur = isWorldExpand ? 0.52 : 0.21;
    const m = new THREE.Mesh(
      new THREE.RingGeometry(0.84, 1, 20),
      new THREE.MeshBasicMaterial({
        color: c,
        transparent: true,
        opacity: 0.84,
        side: THREE.DoubleSide,
        depthWrite: false,
        polygonOffset: true,
        polygonOffsetFactor: -2,
        polygonOffsetUnits: -2,
      })
    );
    m.rotation.x = -Math.PI / 2;
    m.position.set(x, y == null ? 0.05 : y, z);
    m.scale.setScalar(Math.max(0.08, targetR * 0.22));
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
    if (this.fx.length > 96) return;
    if (mode === 'takeoff' || mode === 'land') {
      const isTakeoff = mode === 'takeoff';
      const ring = new THREE.Mesh(
        new THREE.RingGeometry(isTakeoff ? 0.68 : 0.74, 0.96, 16),
        new THREE.MeshBasicMaterial({
          color: c,
          transparent: true,
          opacity: isTakeoff ? 0.34 : 0.28,
          side: THREE.DoubleSide,
          depthWrite: false,
          polygonOffset: true,
          polygonOffsetFactor: -2,
          polygonOffsetUnits: -2,
        })
      );
      ring.rotation.x = -Math.PI / 2;
      ring.position.set(x, y + (isTakeoff ? 0.05 : 0.04), z);
      ring.scale.setScalar(0.28 * scale);
      ring.renderOrder = 3;
      this.scene.add(ring);
      const dur = isTakeoff ? 0.44 : 0.34;
      this.fx.push({
        m: ring,
        l: dur,
        t: dur,
        wind: {
          kind: 'ring',
          vx: 0,
          vy: isTakeoff ? 0.24 : 0.04,
          vz: 0,
          maxOp: isTakeoff ? 0.34 : 0.28,
          sx: 0.28 * scale,
          sy: 0.28 * scale,
          sz: 0.28 * scale,
          grow: isTakeoff ? 1.65 : 1.5,
          spin: isTakeoff ? 2.4 : 1.4,
        },
      });

      if (isTakeoff) {
        const wispCount = 2;
        for (let i = 0; i < wispCount; i++) {
          const ang = Math.random() * Math.PI * 2 + i * Math.PI;
          const rad = 0.14 * scale;
          const wisp = new THREE.Mesh(
            this.cylGeo,
            new THREE.MeshBasicMaterial({
              color: c,
              transparent: true,
              opacity: 0.24,
              depthWrite: false,
            })
          );
          const wx = 0.018 * scale;
          const wy = 0.24 * scale;
          wisp.position.set(x + Math.cos(ang) * rad, y + 0.14 * scale, z + Math.sin(ang) * rad);
          wisp.rotation.set(rnd(-0.22, 0.22), ang, rnd(-0.22, 0.22));
          wisp.scale.set(wx, wy, wx);
          wisp.castShadow = false;
          wisp.receiveShadow = false;
          wisp.renderOrder = 4;
          this.scene.add(wisp);
          const wDur = rnd(0.32, 0.42);
          this.fx.push({
            m: wisp,
            l: wDur,
            t: wDur,
            wind: {
              kind: 'wisp',
              vx: Math.cos(ang) * 0.26 * scale,
              vy: rnd(0.75, 1.15) * scale,
              vz: Math.sin(ang) * 0.26 * scale,
              maxOp: 0.25,
              sx: wx,
              sy: wy,
              sz: wx,
              grow: 0.45,
              spin: 0,
            },
          });
        }
      }
      return;
    }

    // Subtle mid-air breeze wisp while gliding
    const wisp = new THREE.Mesh(
      this.cylGeo,
      new THREE.MeshBasicMaterial({
        color: c,
        transparent: true,
        opacity: 0.2,
        depthWrite: false,
      })
    );
    const spd = Math.hypot(mvx, mvz);
    const wx = 0.015 * scale;
    const wy = 0.28 * scale;
    const ox = rnd(-0.14, 0.14) * scale;
    const oz = rnd(-0.14, 0.14) * scale;
    wisp.position.set(x + ox, y + rnd(0.06, 0.26) * scale, z + oz);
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
    const gDur = rnd(0.26, 0.34);
    this.fx.push({
      m: wisp,
      l: gDur,
      t: gDur,
      wind: {
        kind: 'wisp',
        vx: -mvx * 0.24 + rnd(-0.08, 0.08),
        vy: -0.22 * scale,
        vz: -mvz * 0.24 + rnd(-0.08, 0.08),
        maxOp: 0.22,
        sx: wx,
        sy: wy,
        sz: wx,
        grow: 0.35,
        spin: 0,
      },
    });
  }

  public flash(x: number, y: number, z: number, c: number, s: number, l: number, geo?: THREE.BufferGeometry): void {
    if (this.fx.length > 112) return;
    const dur = geo ? l : Math.min(l, 0.19);
    const sz = geo ? s : Math.min(s * 0.65, 0.72);
    const m = new THREE.Mesh(
      geo || this.octGeo,
      new THREE.MeshBasicMaterial({
        color: c,
        transparent: true,
        opacity: 0.9,
        depthWrite: false,
      })
    );
    m.position.set(x, y, z);
    m.scale.setScalar(sz * 0.32);
    m.castShadow = false;
    m.receiveShadow = false;
    m.renderOrder = 5;
    this.scene.add(m);
    this.fx.push({ m, l: dur, t: dur, s: sz });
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

    // Pointed top & bottom tear silhouette, gracefully opened in the center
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

    // Outer arcane dark-purple haze framing the rift
    const outerAura = new THREE.Mesh(makeTearGeo(0.32, 0.78), mkPortalMat(0x5b21b6, 0.52));
    outerAura.position.z = -0.006;
    outerAura.renderOrder = 3;
    portalCore.add(outerAura);

    // Luminous mystic-violet rim outlining the dark tear
    const rimGlow = new THREE.Mesh(makeTearGeo(0.255, 0.72), mkPortalMat(0xa855f7, 0.86));
    rimGlow.position.z = 0;
    rimGlow.renderOrder = 4;
    portalCore.add(rimGlow);

    // Deep pitch-black void core
    const voidMesh = new THREE.Mesh(makeTearGeo(0.205, 0.65), mkPortalMat(0x04010a, 0.98));
    voidMesh.position.z = 0.005;
    voidMesh.renderOrder = 5;
    portalCore.add(voidMesh);

    // Subtle deep-violet arcane mist inside the black void
    const innerWisp = new THREE.Mesh(makeTearGeo(0.115, 0.52), mkPortalMat(0x4c1d95, 0.52));
    innerWisp.position.z = 0.009;
    innerWisp.renderOrder = 6;
    portalCore.add(innerWisp);

    // Soft static dark-purple ground glow (non-rotating)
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
        mesh.geometry?.dispose?.();
        const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
        mats.forEach((mat) => mat?.dispose?.());
      }
    });
  }

  private riftResidueFx(x: number, y: number, z: number, c: number, scale = 1): void {
    const s = Math.max(0.65, scale);
    this.softRing(x, y, z, 0xd8b4fe, 0.12 * s, 1.55, 0.24, 0.55);
    const hues = [c, 0xc084fc, 0x93c5fd];
    for (let i = 0; i < 6 && this.ps.length < 185; i++) {
      const ang = (i / 6) * Math.PI * 2 + rnd(-0.35, 0.35);
      const spd = rnd(0.28, 0.72) * s;
      const sz = rnd(0.022, 0.038) * s;
      this.spawnParticle(
        this.octGeo,
        x + Math.cos(ang) * 0.08 * s,
        y + rnd(-0.22, 0.22) * s,
        z + Math.sin(ang) * 0.08 * s,
        hues[i % hues.length],
        0x5b21b6,
        sz,
        sz * 1.45,
        sz,
        Math.cos(ang) * spd,
        rnd(0.18, 0.56),
        Math.sin(ang) * spd,
        rnd(0.3, 0.52),
        { opacity: 0.92, grav: 0.45, drag: 4.4, spin: 9, floor: Math.max(0.03, y - 0.68) }
      );
    }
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
        closeWindow: Math.min(0.14, life * 0.28),
        baseScale: scale,
        color: c,
      },
    });
    if (initialOpen < 0.5) {
      this.softRing(x, y - 0.68, z, 0xa855f7, 0.16 * scale, 1.8, 0.22, 0.52);
      this.burst(x, y, z, 0xc084fc, 5, 0.95, 0.042);
    }
    return g;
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
    mkMesh(gCyl(0.52, 0.56, 0.1, 6), 0x8c8a86, 0, 0.05, 0, g);
    mkMesh(gBox(0.58, 1.3, 0.16), 0x9a968e, 0, 0.72, 0, g);
    mkMesh(gBox(0.64, 0.1, 0.24), 0x7a766e, 0, 1.38, 0, g);
    mkMesh(gBox(0.32, 0.64, 0.04), AC, 0, 0.78, 0.095, g, 0xffb000);
    const bm = mkMesh(
      gCyl(0.14, 0.14, 3.4, 6),
      AC,
      0,
      1.75,
      0,
      g,
      AC,
      { transparent: true, opacity: 0.22, depthWrite: false, unique: true }
    );
    bm.castShadow = false;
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
      gCyl(0.22, 0.22, 2.8, 6),
      c,
      0,
      1.4,
      0,
      g,
      c,
      { transparent: true, opacity: 0.4, depthWrite: false, unique: true }
    );
    bm.castShadow = false;
    this.wave(x, z, c, 1.4);
    this.burst(x, 0.4, z, c, 18, 1.8, 0.1);
    setTimeout(() => this.scene.remove(g), 4000);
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

  public update(dt: number): void {
    this.fx = this.fx.filter((f) => {
      f.t -= dt;
      const k = Math.min(1, Math.max(0, 1 - f.t / f.l));
      if (f.arc && f.mt) {
        const ease = 1 - Math.pow(1 - k, 3);
        (f.mt.material as THREE.MeshBasicMaterial).opacity = 0.95 * (1 - k * k);
        const baseSc = f.slash?.baseScale ?? 0.82;
        f.m.scale.setScalar(baseSc + ease * 0.24);
        if (f.slash?.spin) {
          f.m.rotation.y += f.slash.spin * dt;
        }
      } else if (f.bolt) {
        const b = f.bolt;
        const m = f.m as THREE.Mesh;
        m.position.set(
          b.x0 + (b.x1 - b.x0) * k,
          b.y0 + (b.y1 - b.y0) * k,
          b.z0 + (b.z1 - b.z0) * k
        );
        (m.material as THREE.MeshBasicMaterial).opacity = k > 0.8 ? (1 - k) / 0.2 : 0.96;
        if (f.t <= 0 && b.hitBurst) {
          this.hitImpact(b.x1, b.y1, b.z1, b.c, 0.72);
        }
      } else if (f.thrust) {
        const m = f.m as THREE.Mesh;
        const th = f.thrust;
        const ease = 1 - Math.pow(1 - k, 3);
        m.position.set(th.x0 + th.dx * ease, th.y0, th.z0 + th.dz * ease);
        const thin = Math.max(0.2, 1 - k * 0.74);
        m.scale.set(th.sx * thin, th.sy * (0.7 + ease * 0.55), th.sz * thin);
        (m.material as THREE.MeshBasicMaterial).opacity = 0.94 * Math.pow(1 - k, 1.35);
      } else if (f.beam) {
        const m = f.m as THREE.Mesh;
        const bm = f.beam;
        const ease = 1 - Math.pow(1 - k, 3);
        const fade = k < 0.14 ? k / 0.14 : Math.pow(Math.max(0, 1 - (k - 0.14) / 0.86), 1.45);
        const radMul = 1.18 - ease * 0.86;
        m.scale.set(bm.r * radMul, bm.h * (0.85 + Math.min(1, k * 4) * 0.15), bm.r * radMul);
        (m.material as THREE.MeshBasicMaterial).opacity = 0.82 * Math.max(0, fade);
      } else if (f.wind) {
        const m = f.m as THREE.Mesh;
        const w = f.wind;
        m.position.x += w.vx * dt;
        m.position.y += w.vy * dt;
        m.position.z += w.vz * dt;
        if (w.kind === 'ring') {
          const ease = 1 - Math.pow(1 - k, 3);
          const sc = w.sx * (1 + ease * w.grow);
          m.scale.set(sc, sc, sc);
          m.rotation.z += w.spin * dt;
          (m.material as THREE.Material & { opacity: number }).opacity = w.maxOp * (1 - k) * (1 - k);
        } else {
          const fade = k < 0.2 ? k / 0.2 : 1 - (k - 0.2) / 0.8;
          const thin = Math.max(0.25, 1 - k * 0.65);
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
      } else if (!f.line) {
        const m = f.m as THREE.Mesh;
        const ease = 1 - Math.pow(1 - k, 3);
        const mat = m.material as THREE.Material & { opacity: number };
        const isRing = (m.geometry as THREE.BufferGeometry)?.type === 'RingGeometry';
        if (isRing) {
          m.scale.setScalar((f.s || 1) * (0.22 + 0.78 * ease));
          mat.opacity = 0.84 * (1 - k) * (1 - k);
        } else {
          m.scale.setScalar((f.s || 1) * (0.3 + 0.7 * ease));
          mat.opacity = 0.9 * (1 - k) * (1 - k);
        }
      }
      if (f.t <= 0) {
        if (f.rift) {
          const p = f.m.position;
          this.riftResidueFx(p.x, p.y, p.z, f.rift.color, f.rift.baseScale);
        }
        this.scene.remove(f.m);
        if (f.rift) {
          this.disposeObjectTree(f.m);
        } else {
          const o = (f.mt || f.m) as THREE.Mesh;
          if (o.material) (o.material as THREE.Material).dispose();
          if (o.geometry && (o.geometry.type === 'RingGeometry' || o.geometry.type === 'CircleGeometry')) {
            o.geometry.dispose();
          }
        }
        return false;
      }
      return true;
    });

    for (let i = this.ps.length - 1; i >= 0; i--) {
      const q = this.ps[i];
      const m = q.m;
      q.l -= dt;
      const g = q.grav ?? 9;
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
        if (q.vy < 0) q.vy = -q.vy * 0.16;
        q.vx *= 0.82;
        q.vz *= 0.82;
      } else {
        m.position.y = ny;
      }
      m.position.z += q.vz * dt;
      const sp = q.spin ?? 8;
      m.rotation.x += dt * sp;
      m.rotation.z += dt * (sp * 0.75);
      if (q.baseOp != null && q.maxL) {
        const frac = Math.max(0, Math.min(1, q.l / q.maxL));
        (m.material as THREE.Material & { opacity: number }).opacity = q.baseOp * frac;
      }
      if (q.l < 0.2) m.scale.multiplyScalar(Math.max(0, 1 - dt * 8));
      if (q.l <= 0) {
        this.scene.remove(m);
        (m.material as THREE.Material).dispose();
        this.ps.splice(i, 1);
      }
    }
  }

  public clear(): void {
    for (const f of this.fx) {
      this.scene.remove(f.m);
      if (f.rift) {
        this.disposeObjectTree(f.m);
      } else {
        const o = (f.mt || f.m) as THREE.Mesh;
        if (o.material) (o.material as THREE.Material).dispose();
        if (o.geometry && (o.geometry.type === 'RingGeometry' || o.geometry.type === 'CircleGeometry')) {
          o.geometry.dispose();
        }
      }
    }
    this.fx = [];
    for (const q of this.ps) {
      this.scene.remove(q.m);
      (q.m.material as THREE.Material).dispose();
    }
    this.ps = [];
  }
}
