import * as THREE from 'three';
import { gBox, gCyl, gSph, gTorus, grp, mkMesh, pbrMat } from '../materials';

const rnd = (a: number, b: number) => a + Math.random() * (b - a);

export interface FxItem {
  m: THREE.Object3D;
  mt?: THREE.Mesh;
  l: number;
  t: number;
  s?: number;
  arc?: number;
  line?: number;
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
  private sphGeo = gSph(1, 10, 8);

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

  public arc(x: number, y: number, z: number, yaw: number, c: number, vertical: boolean | number, r: number): void {
    const g = grp(this.scene, x, y, z);
    g.rotation.y = yaw;
    const m = new THREE.Mesh(
      new THREE.RingGeometry(r * 0.55, r, 28, 1, vertical ? -0.5 : -Math.PI / 2 - 1.3, vertical ? 2.4 : 2.6),
      new THREE.MeshBasicMaterial({
        color: c,
        transparent: true,
        opacity: 0.92,
        side: THREE.DoubleSide,
        depthWrite: false,
        polygonOffset: true,
        polygonOffsetFactor: -2,
        polygonOffsetUnits: -2,
      })
    );
    if (vertical) m.rotation.y = -Math.PI / 2;
    else m.rotation.x = -Math.PI / 2;
    m.renderOrder = 4;
    g.add(m);
    this.fx.push({ m: g, mt: m, l: 0.22, t: 0.22, arc: 1 });
  }

  public wave(x: number, z: number, c: number, r: number, y?: number): void {
    const m = new THREE.Mesh(
      new THREE.RingGeometry(0.78, 1, 36),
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

  public sparkRing(g: THREE.Group, y: number, r: number, c: number): THREE.Mesh {
    const m = mkMesh(
      gTorus(r, 0.035, 8, 32),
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
    mkMesh(gCyl(0.52, 0.56, 0.1, 10), 0x8c8a86, 0, 0.05, 0, g);
    mkMesh(gBox(0.58, 1.3, 0.16), 0x9a968e, 0, 0.72, 0, g);
    mkMesh(gBox(0.64, 0.1, 0.24), 0x7a766e, 0, 1.38, 0, g);
    mkMesh(gBox(0.32, 0.64, 0.04), AC, 0, 0.78, 0.095, g, 0xffb000);
    const bm = mkMesh(
      gCyl(0.14, 0.14, 3.4, 10),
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
    mkMesh(gCyl(0.52, 0.56, 0.1, 10), 0x8c8a86, 0, 0.05, 0, g);
    for (let k = 0; k < 4; k++) {
      const a = k * Math.PI / 2 + 0.8;
      mkMesh(gBox(0.1, 0.44, 0.1), 0x9a968e, Math.cos(a) * 0.55, 0.22, Math.sin(a) * 0.55, g);
    }
    const bm = mkMesh(
      gCyl(0.22, 0.22, 2.8, 10),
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
      const k = 1 - f.t / f.l;
      if (f.arc && f.mt) {
        (f.mt.material as THREE.MeshBasicMaterial).opacity = 0.9 * (1 - k);
        f.m.scale.setScalar(1 + k * 0.25);
      } else if (!f.line) {
        const m = f.m as THREE.Mesh;
        m.scale.setScalar((f.s || 1) * (0.2 + k));
        (m.material as THREE.Material & { opacity: number }).opacity = 1 - k;
      }
      if (f.t <= 0) {
        this.scene.remove(f.m);
        const o = (f.mt || f.m) as THREE.Mesh;
        if (o.material) (o.material as THREE.Material).dispose();
        if (o.geometry && o.geometry.type === 'RingGeometry') o.geometry.dispose();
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
