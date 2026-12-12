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
    sx: number;
    sy: number;
    sz: number;
  };
  beam?: {
    r: number;
    h: number;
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
  };
}

export interface ParticleItem {
  m: THREE.Mesh;
  vx: number;
  vy: number;
  vz: number;
  l: number;
}

export class FxSystem {
  public fx: FxItem[] = [];
  public ps: ParticleItem[] = [];
  private scene: THREE.Scene;
  private boxGeo = gBox(1, 1, 1);
  private sphGeo = gIco(1, 0);
  private cylGeo = gCyl(0.5, 0.5, 1, 6);

  constructor(scene: THREE.Scene) {
    this.scene = scene;
  }

  public burst(x: number, y: number, z: number, c: number, n: number, v: number, sz: number): void {
    const em = (c >> 1) & 0x7f7f7f;
    for (let i = 0; i < n && this.ps.length < 180; i++) {
      const m = new THREE.Mesh(
        this.boxGeo,
        pbrMat(c, em, { roughness: 0.5, metalness: 0.1, unique: true })
      );
      m.position.set(x, y, z);
      m.castShadow = false;
      m.receiveShadow = false;
      m.scale.setScalar(sz * rnd(0.6, 1.4));
      this.scene.add(m);
      this.ps.push({
        m,
        vx: rnd(-v, v),
        vy: rnd(v * 0.5, v * 1.6),
        vz: rnd(-v, v),
        l: rnd(0.35, 0.7),
      });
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
    sweepRad = 2.5
  ): void {
    const g = grp(this.scene, x, y, z);
    g.rotation.y = yaw;
    const isFull = sweepRad >= Math.PI * 1.95;
    const startAng = isFull ? 0 : -Math.PI / 2 - sweepRad * 0.5;
    const m = new THREE.Mesh(
      new THREE.RingGeometry(r * 0.56, r, isFull ? 16 : 10, 1, startAng, sweepRad),
      new THREE.MeshBasicMaterial({
        color: c,
        transparent: true,
        opacity: 0.94,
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
    g.add(m);
    this.fx.push({ m: g, mt: m, l: isFull ? 0.28 : 0.22, t: isFull ? 0.28 : 0.22, arc: 1 });
  }

  public arc(x: number, y: number, z: number, yaw: number, c: number, vertical: boolean | number, r: number): void {
    this.slash(x, y, z, yaw, c, vertical ? Math.PI * 0.48 : 0.14, r, 2.5);
  }

  public thrust(x: number, y: number, z: number, yaw: number, c: number, len = 1.1, w = 0.085): void {
    const m = new THREE.Mesh(
      this.cylGeo,
      pbrMat(c, c, { transparent: true, opacity: 0.92, depthWrite: false, unique: true })
    );
    m.position.set(x + Math.sin(yaw) * (len * 0.45), y, z + Math.cos(yaw) * (len * 0.45));
    m.rotation.order = 'YXZ';
    m.rotation.y = yaw;
    m.rotation.x = Math.PI / 2;
    m.scale.set(w, len, w);
    m.castShadow = false;
    m.receiveShadow = false;
    m.renderOrder = 4;
    this.scene.add(m);
    this.fx.push({ m, l: 0.2, t: 0.2, thrust: { sx: w, sy: len, sz: w } });
  }

  public bolt(
    x0: number,
    y0: number,
    z0: number,
    x1: number,
    y1: number,
    z1: number,
    c: number,
    sz = 0.08,
    speed = 13.5,
    hitBurst = true
  ): void {
    const dx = x1 - x0;
    const dy = y1 - y0;
    const dz = z1 - z0;
    const dist = Math.hypot(dx, dy, dz);
    const dur = Math.max(0.11, Math.min(0.32, dist / Math.max(4, speed)));
    const m = new THREE.Mesh(
      this.boxGeo,
      pbrMat(c, c, { transparent: true, opacity: 0.96, depthWrite: false, unique: true })
    );
    m.position.set(x0, y0, z0);
    m.lookAt(x1, y1, z1);
    m.scale.set(sz * 0.72, sz * 0.72, Math.max(sz * 3.4, 0.24));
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

  public beam(x: number, y0: number, z: number, c: number, r = 0.16, h = 4.2, l = 0.34): void {
    const m = new THREE.Mesh(
      this.cylGeo,
      pbrMat(c, c, { transparent: true, opacity: 0.88, depthWrite: false, unique: true })
    );
    m.position.set(x, y0 + h * 0.5, z);
    m.scale.set(r, h, r);
    m.castShadow = false;
    m.receiveShadow = false;
    m.renderOrder = 4;
    this.scene.add(m);
    this.fx.push({ m, l, t: l, beam: { r, h } });
  }

  public wave(x: number, z: number, c: number, r: number, y?: number): void {
    const m = new THREE.Mesh(
      new THREE.RingGeometry(0.78, 1, 12),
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
    m.rotation.x = -Math.PI / 2;
    m.position.set(x, y == null ? 0.05 : y, z);
    m.renderOrder = 3;
    this.scene.add(m);
    this.fx.push({ m, l: 0.36, t: 0.36, s: r });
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
    const m = new THREE.Mesh(
      geo || this.sphGeo,
      pbrMat(c, c, { transparent: true, opacity: 0.9, depthWrite: false, unique: true })
    );
    m.position.set(x, y, z);
    m.castShadow = false;
    m.receiveShadow = false;
    this.scene.add(m);
    this.fx.push({ m, l, t: l, s });
  }

  public createDimensionalRiftGroup(c = 0x6ce8ff, scale = 1): THREE.Group {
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

    // Core vertical oval container (rotates/scales independently from ground rune ring)
    const portalCore = new THREE.Group();
    g.add(portalCore);

    const voidMesh = new THREE.Mesh(new THREE.CircleGeometry(0.42, 24), mkPortalMat(0x070316, 0.94));
    voidMesh.scale.set(0.56, 1.36, 1);
    voidMesh.renderOrder = 3;
    portalCore.add(voidMesh);

    const innerGlow = new THREE.Mesh(new THREE.CircleGeometry(0.47, 24), mkPortalMat(c, 0.62));
    innerGlow.scale.set(0.65, 1.46, 1);
    innerGlow.position.z = 0.004;
    innerGlow.renderOrder = 4;
    portalCore.add(innerGlow);

    const coreSlit = new THREE.Mesh(new THREE.CircleGeometry(0.2, 16), mkPortalMat(0xe8fdff, 0.8));
    coreSlit.scale.set(0.24, 1.24, 1);
    coreSlit.position.z = 0.008;
    coreSlit.renderOrder = 5;
    portalCore.add(coreSlit);

    const rimOuter = new THREE.Mesh(new THREE.RingGeometry(0.42, 0.54, 24), mkPortalMat(0xa6f0ff, 0.88));
    rimOuter.scale.set(0.7, 1.5, 1);
    rimOuter.position.z = 0.012;
    rimOuter.renderOrder = 5;
    portalCore.add(rimOuter);

    const runeRing = new THREE.Mesh(new THREE.RingGeometry(0.54, 0.62, 6), mkPortalMat(0xa974ff, 0.72));
    runeRing.scale.set(0.78, 1.58, 1);
    runeRing.position.z = 0.015;
    runeRing.renderOrder = 6;
    portalCore.add(runeRing);

    const shards: THREE.Mesh[] = [];
    for (let s = 0; s < 6; s++) {
      const sh = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.048, 0),
        mkPortalMat(s % 2 === 0 ? 0xcdf7ff : 0xb384ff, 0.88)
      );
      sh.scale.set(0.75, 1.65, 0.75);
      sh.renderOrder = 6;
      portalCore.add(sh);
      shards.push(sh);
    }

    // Horizontal ground glow sigil beneath the floating tear
    const groundRing = new THREE.Mesh(
      new THREE.RingGeometry(0.38, 0.54, 20),
      new THREE.MeshBasicMaterial({
        color: c,
        transparent: true,
        opacity: 0.55,
        side: THREE.DoubleSide,
        depthWrite: false,
        polygonOffset: true,
        polygonOffsetFactor: -2,
        polygonOffsetUnits: -2,
      })
    );
    groundRing.rotation.x = -Math.PI / 2;
    groundRing.position.y = -0.73;
    groundRing.renderOrder = 3;
    g.add(groundRing);

    g.userData = {
      portalCore,
      voidMesh,
      innerGlow,
      coreSlit,
      rimOuter,
      runeRing,
      shards,
      groundRing,
      spinTime: Math.random() * 6,
    };
    return g;
  }

  public animateDimensionalRiftGroup(
    g: THREE.Group,
    dt: number,
    openFrac: number,
    opacityMul = 1
  ): void {
    const u = g.userData;
    if (!u?.portalCore) return;
    u.spinTime = (u.spinTime || 0) + dt;
    const t = u.spinTime;
    const op = Math.max(0.01, Math.min(1.08, openFrac));
    const vis = Math.max(0, Math.min(1, opacityMul));

    const pulse = 1 + 0.06 * Math.sin(t * 7.2);
    u.portalCore.scale.set(Math.max(0.04, op * pulse), Math.max(0.18, (0.32 + 0.68 * op) * pulse), 1);

    u.rimOuter.rotation.z += dt * (1.8 + op * 1.4);
    u.runeRing.rotation.z -= dt * (1.3 + op * 1.1);
    u.coreSlit.scale.set((0.22 + 0.06 * Math.sin(t * 11)) * Math.max(0.25, op), 1.24, 1);

    (u.voidMesh.material as THREE.MeshBasicMaterial).opacity = 0.94 * vis;
    (u.innerGlow.material as THREE.MeshBasicMaterial).opacity = (0.56 + 0.14 * Math.sin(t * 6)) * vis;
    (u.coreSlit.material as THREE.MeshBasicMaterial).opacity = (0.72 + 0.2 * Math.sin(t * 9)) * vis;
    (u.rimOuter.material as THREE.MeshBasicMaterial).opacity = 0.88 * vis;
    (u.runeRing.material as THREE.MeshBasicMaterial).opacity = 0.72 * vis;

    const shards = (u.shards as THREE.Mesh[]) || [];
    for (let i = 0; i < shards.length; i++) {
      const ang = t * 2.1 + (i / shards.length) * Math.PI * 2;
      const rx = 0.42 * (0.4 + 0.6 * op);
      const ry = 0.76 * (0.5 + 0.5 * op);
      shards[i].position.set(Math.cos(ang) * rx, Math.sin(ang) * ry, 0.025 + Math.sin(ang * 2) * 0.03);
      shards[i].rotation.z = ang + Math.PI * 0.5;
      shards[i].rotation.y = t * 2.6 + i;
      (shards[i].material as THREE.MeshBasicMaterial).opacity = 0.85 * vis * Math.min(1, op * 1.4);
    }

    if (u.groundRing) {
      u.groundRing.rotation.z += dt * 1.6;
      const grScale = 0.3 + 0.75 * op;
      u.groundRing.scale.setScalar(grScale);
      (u.groundRing.material as THREE.MeshBasicMaterial).opacity = 0.54 * vis * Math.min(1, op * 1.2);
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

  public dimensionalRift(
    x: number,
    y: number,
    z: number,
    yaw: number,
    c = 0x6ce8ff,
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
        closeWindow: Math.min(0.68, life * 0.34),
        baseScale: scale,
      },
    });
    if (initialOpen < 0.5) {
      this.wave(x, z, c, 1.25 * scale, y - 0.73 * scale);
      this.burst(x, y, z, c, 12, 1.6, 0.075);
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
        (f.mt.material as THREE.MeshBasicMaterial).opacity = 0.92 * (1 - k);
        f.m.scale.setScalar(1 + k * 0.26);
      } else if (f.bolt) {
        const b = f.bolt;
        const m = f.m as THREE.Mesh;
        m.position.set(
          b.x0 + (b.x1 - b.x0) * k,
          b.y0 + (b.y1 - b.y0) * k,
          b.z0 + (b.z1 - b.z0) * k
        );
        (m.material as THREE.Material & { opacity: number }).opacity = 1 - k * 0.25;
        if (f.t <= 0 && b.hitBurst) {
          this.burst(b.x1, b.y1, b.z1, b.c, 4, 1.15, 0.05);
        }
      } else if (f.thrust) {
        const m = f.m as THREE.Mesh;
        const th = f.thrust;
        m.scale.set(th.sx * (1 - k * 0.5), th.sy * (0.75 + k * 0.55), th.sz * (1 - k * 0.5));
        (m.material as THREE.Material & { opacity: number }).opacity = 0.92 * (1 - k);
      } else if (f.beam) {
        const m = f.m as THREE.Mesh;
        const bm = f.beam;
        const fade = k < 0.25 ? k / 0.25 : 1 - (k - 0.25) / 0.75;
        m.scale.set(bm.r * (1.25 - k * 0.6), bm.h, bm.r * (1.25 - k * 0.6));
        (m.material as THREE.Material & { opacity: number }).opacity = 0.88 * Math.max(0, fade);
      } else if (f.wind) {
        const m = f.m as THREE.Mesh;
        const w = f.wind;
        m.position.x += w.vx * dt;
        m.position.y += w.vy * dt;
        m.position.z += w.vz * dt;
        if (w.kind === 'ring') {
          const ease = 1 - (1 - k) * (1 - k);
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
        const openDur = 0.28;
        let openFrac = 1;
        let opMul = 1;
        if (rf.initialOpen < 0.99 && elapsed < openDur) {
          const u = elapsed / openDur;
          openFrac = rf.initialOpen + (1 - rf.initialOpen) * (1 - (1 - u) * (1 - u));
        }
        if (f.t < rf.closeWindow) {
          const cu = Math.max(0, f.t / Math.max(0.01, rf.closeWindow));
          openFrac *= Math.pow(cu, 0.85);
          opMul = cu;
        }
        this.animateDimensionalRiftGroup(f.m as THREE.Group, dt, openFrac, opMul);
      } else if (!f.line) {
        const m = f.m as THREE.Mesh;
        m.scale.setScalar((f.s || 1) * (0.2 + k));
        (m.material as THREE.Material & { opacity: number }).opacity = 1 - k;
      }
      if (f.t <= 0) {
        this.scene.remove(f.m);
        if (f.rift) {
          this.disposeObjectTree(f.m);
        } else {
          const o = (f.mt || f.m) as THREE.Mesh;
          if (o.material) (o.material as THREE.Material).dispose();
          if (o.geometry && o.geometry.type === 'RingGeometry') o.geometry.dispose();
        }
        return false;
      }
      return true;
    });

    for (let i = this.ps.length - 1; i >= 0; i--) {
      const q = this.ps[i];
      const m = q.m;
      q.l -= dt;
      q.vy -= 9 * dt;
      m.position.x += q.vx * dt;
      m.position.y = Math.max(0.03, m.position.y + q.vy * dt);
      m.position.z += q.vz * dt;
      m.rotation.x += dt * 8;
      m.rotation.z += dt * 6;
      if (q.l < 0.2) m.scale.multiplyScalar(Math.max(0, 1 - dt * 8));
      if (q.l <= 0) {
        this.scene.remove(m);
        (m.material as THREE.Material).dispose();
        this.ps.splice(i, 1);
      }
    }
  }
}
