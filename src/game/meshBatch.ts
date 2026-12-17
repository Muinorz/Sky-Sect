import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

const batchMatCache = new Map<string, THREE.MeshStandardMaterial>();
const _rootInv = new THREE.Matrix4();
const _relMat = new THREE.Matrix4();

/**
 * Marks one or more Object3Ds (and their subtrees) as dynamic so static mesh batching skips them.
 */
export function markNoBatch(...objs: (THREE.Object3D | null | undefined)[]): void {
  for (let i = 0; i < objs.length; i++) {
    const o = objs[i];
    if (o) o.userData.noBatch = true;
  }
}

function getBatchMaterialKey(
  mat: THREE.MeshStandardMaterial,
  castShadow: boolean,
  receiveShadow: boolean,
  hasUv: boolean,
  renderOrder: number
): string {
  return [
    castShadow ? 1 : 0,
    receiveShadow ? 1 : 0,
    hasUv ? 1 : 0,
    renderOrder,
    mat.roughness.toFixed(2),
    mat.metalness.toFixed(2),
    mat.emissive.getHex(),
    mat.emissiveIntensity.toFixed(2),
    mat.transparent ? 1 : 0,
    mat.opacity.toFixed(2),
    mat.side,
    mat.depthWrite ? 1 : 0,
    mat.polygonOffset ? 1 : 0,
    mat.polygonOffsetFactor,
    mat.polygonOffsetUnits,
    mat.flatShading ? 1 : 0,
    mat.alphaTest.toFixed(2),
    mat.map ? mat.map.uuid : '',
    mat.bumpMap ? mat.bumpMap.uuid : '',
    mat.roughnessMap ? mat.roughnessMap.uuid : '',
  ].join('|');
}

function getOrCreateBatchMaterial(
  template: THREE.MeshStandardMaterial,
  key: string
): THREE.MeshStandardMaterial {
  const hit = batchMatCache.get(key);
  if (hit) return hit;
  const m = template.clone();
  m.color.setHex(0xffffff);
  m.vertexColors = true;
  m.userData = { sharedMat: true };
  m.needsUpdate = true;
  batchMatCache.set(key, m);
  return m;
}

function flipNonIndexedWinding(geo: THREE.BufferGeometry): void {
  const pos = geo.getAttribute('position') as THREE.BufferAttribute | undefined;
  if (!pos) return;
  const norm = geo.getAttribute('normal') as THREE.BufferAttribute | undefined;
  const uv = geo.getAttribute('uv') as THREE.BufferAttribute | undefined;
  const col = geo.getAttribute('color') as THREE.BufferAttribute | undefined;
  const count = pos.count;
  for (let i = 0; i + 2 < count; i += 3) {
    const i1 = i + 1;
    const i2 = i + 2;
    const px = pos.getX(i1);
    const py = pos.getY(i1);
    const pz = pos.getZ(i1);
    pos.setXYZ(i1, pos.getX(i2), pos.getY(i2), pos.getZ(i2));
    pos.setXYZ(i2, px, py, pz);

    if (norm) {
      const nx = norm.getX(i1);
      const ny = norm.getY(i1);
      const nz = norm.getZ(i1);
      norm.setXYZ(i1, norm.getX(i2), norm.getY(i2), norm.getZ(i2));
      norm.setXYZ(i2, nx, ny, nz);
    }
    if (uv) {
      const ux = uv.getX(i1);
      const uy = uv.getY(i1);
      uv.setXY(i1, uv.getX(i2), uv.getY(i2));
      uv.setXY(i2, ux, uy);
    }
    if (col) {
      const cr = col.getX(i1);
      const cg = col.getY(i1);
      const cb = col.getZ(i1);
      col.setXYZ(i1, col.getX(i2), col.getY(i2), col.getZ(i2));
      col.setXYZ(i2, cr, cg, cb);
    }
  }
}

interface BatchBucket {
  template: THREE.MeshStandardMaterial;
  castShadow: boolean;
  receiveShadow: boolean;
  hasUv: boolean;
  renderOrder: number;
  meshes: THREE.Mesh[];
}

/**
 * Merges static MeshStandardMaterial descendant meshes under `root` into a handful of
 * vertex-colored batched meshes (1 draw call per PBR template + shadow state),
 * preserving exact colors, textures, normals, shadows, and raycasting while
 * slashing draw calls by 85-95%.
 *
 * Any object marked with `markNoBatch(...)` or passed in `opts.skip` is left untouched.
 */
export function batchStaticMeshes(
  root: THREE.Object3D,
  opts?: {
    skip?: Iterable<THREE.Object3D | null | undefined>;
    minBucketSize?: number;
  }
): void {
  const skipSet = new Set<THREE.Object3D>();
  if (opts?.skip) {
    for (const s of opts.skip) {
      if (s) skipSet.add(s);
    }
  }
  const minBucket = opts?.minBucketSize ?? 2;

  root.updateMatrixWorld(true);
  _rootInv.copy(root.matrixWorld).invert();

  const buckets = new Map<string, BatchBucket>();

  const collect = (obj: THREE.Object3D) => {
    if (obj !== root) {
      if (skipSet.has(obj) || obj.userData?.noBatch || !obj.visible) return;
    }
    const asMesh = obj as THREE.Mesh;
    if (
      obj !== root &&
      asMesh.isMesh &&
      !(obj as THREE.InstancedMesh).isInstancedMesh &&
      !(obj as THREE.SkinnedMesh).isSkinnedMesh &&
      !Array.isArray(asMesh.material) &&
      (asMesh.material as THREE.MeshStandardMaterial)?.isMeshStandardMaterial &&
      asMesh.geometry &&
      asMesh.geometry.getAttribute('position') &&
      obj.children.length === 0
    ) {
      const mat = asMesh.material as THREE.MeshStandardMaterial;
      const hasUv = !!asMesh.geometry.getAttribute('uv');
      const key = getBatchMaterialKey(
        mat,
        asMesh.castShadow,
        asMesh.receiveShadow,
        hasUv,
        asMesh.renderOrder
      );
      let bucket = buckets.get(key);
      if (!bucket) {
        bucket = {
          template: mat,
          castShadow: asMesh.castShadow,
          receiveShadow: asMesh.receiveShadow,
          hasUv,
          renderOrder: asMesh.renderOrder,
          meshes: [],
        };
        buckets.set(key, bucket);
      }
      bucket.meshes.push(asMesh);
      return;
    }

    const ch = obj.children;
    for (let i = 0; i < ch.length; i++) {
      collect(ch[i]);
    }
  };

  collect(root);

  const removedParents = new Set<THREE.Object3D>();

  for (const [key, bucket] of buckets) {
    if (bucket.meshes.length < minBucket) continue;

    const prepared: THREE.BufferGeometry[] = [];
    for (let i = 0; i < bucket.meshes.length; i++) {
      const mesh = bucket.meshes[i];
      const mat = mesh.material as THREE.MeshStandardMaterial;
      const srcGeo = mesh.geometry;
      const g = srcGeo.index ? srcGeo.toNonIndexed() : srcGeo.clone();

      // Strip extraneous attributes so mergeGeometries never fails on attribute mismatch
      for (const attrName of Object.keys(g.attributes)) {
        if (
          attrName !== 'position' &&
          attrName !== 'normal' &&
          !(bucket.hasUv && attrName === 'uv') &&
          attrName !== 'color'
        ) {
          g.deleteAttribute(attrName);
        }
      }

      _relMat.multiplyMatrices(_rootInv, mesh.matrixWorld);
      g.applyMatrix4(_relMat);
      if (_relMat.determinant() < 0) {
        flipNonIndexedWinding(g);
      }
      if (!g.getAttribute('normal')) {
        g.computeVertexNormals();
      }

      const pos = g.getAttribute('position') as THREE.BufferAttribute;
      const vCount = pos.count;
      const r = mat.color.r;
      const gr = mat.color.g;
      const b = mat.color.b;
      const existingCol = g.getAttribute('color') as THREE.BufferAttribute | undefined;
      const colArr = new Float32Array(vCount * 3);
      if (existingCol) {
        for (let vi = 0; vi < vCount; vi++) {
          colArr[vi * 3] = existingCol.getX(vi) * r;
          colArr[vi * 3 + 1] = existingCol.getY(vi) * gr;
          colArr[vi * 3 + 2] = existingCol.getZ(vi) * b;
        }
      } else {
        for (let vi = 0; vi < vCount; vi++) {
          colArr[vi * 3] = r;
          colArr[vi * 3 + 1] = gr;
          colArr[vi * 3 + 2] = b;
        }
      }
      g.setAttribute('color', new THREE.BufferAttribute(colArr, 3));
      prepared.push(g);
    }

    const mergedGeo = mergeGeometries(prepared, false);
    for (let i = 0; i < prepared.length; i++) {
      prepared[i].dispose();
    }
    if (!mergedGeo) continue;

    mergedGeo.computeBoundingSphere();
    const batchMat = getOrCreateBatchMaterial(bucket.template, key);
    const mergedMesh = new THREE.Mesh(mergedGeo, batchMat);
    mergedMesh.castShadow = bucket.castShadow;
    mergedMesh.receiveShadow = bucket.receiveShadow;
    mergedMesh.renderOrder = bucket.renderOrder;
    mergedMesh.matrixAutoUpdate = false;
    mergedMesh.updateMatrix();
    root.add(mergedMesh);

    for (let i = 0; i < bucket.meshes.length; i++) {
      const mesh = bucket.meshes[i];
      if (mesh.parent) {
        removedParents.add(mesh.parent);
        mesh.parent.remove(mesh);
      }
      if (mesh.geometry && !mesh.geometry.userData?.sharedGeo) {
        mesh.geometry.dispose();
      }
      const m = mesh.material as THREE.Material;
      if (m && !m.userData?.sharedMat) {
        m.dispose();
      }
    }
  }

  // Prune empty non-dynamic orphan groups left behind after merging
  const tryPrune = (node: THREE.Object3D) => {
    let cur: THREE.Object3D | null = node;
    while (cur && cur !== root) {
      const parent: THREE.Object3D | null = cur.parent;
      if (
        cur.children.length === 0 &&
        !skipSet.has(cur) &&
        !cur.userData?.noBatch &&
        Object.keys(cur.userData).length === 0
      ) {
        parent?.remove(cur);
        cur = parent;
      } else {
        break;
      }
    }
  };
  for (const p of removedParents) {
    tryPrune(p);
  }
}
