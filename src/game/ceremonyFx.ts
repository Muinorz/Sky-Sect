import * as THREE from 'three';

export type CeremonyTextureKind = 'outer' | 'inner' | 'blade' | 'veil';

const ceremonyTexCache: Partial<Record<CeremonyTextureKind, THREE.CanvasTexture>> = {};

export function getCeremonyTexture(kind: CeremonyTextureKind): THREE.CanvasTexture {
  const cached = ceremonyTexCache[kind];
  if (cached) return cached;

  const canvas = document.createElement('canvas');
  if (kind === 'outer') {
    canvas.width = 256;
    canvas.height = 256;
    const ctx = canvas.getContext('2d')!;
    const cx = 128;
    const cy = 128;
    ctx.clearRect(0, 0, 256, 256);
    ctx.strokeStyle = 'rgba(255,255,255,0.92)';
    ctx.fillStyle = 'rgba(255,255,255,0.92)';

    // Outer Bagua rings
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(cx, cy, 118, 0, Math.PI * 2);
    ctx.stroke();

    ctx.lineWidth = 1.6;
    ctx.globalAlpha = 0.72;
    ctx.beginPath();
    ctx.arc(cx, cy, 95, 0, Math.PI * 2);
    ctx.stroke();

    // 8 Bagua trigram dashes
    ctx.lineWidth = 2.6;
    for (let i = 0; i < 8; i++) {
      const ang = (i / 8) * Math.PI * 2;
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(ang);
      for (let b = 0; b < 3; b++) {
        const r = 101 + b * 5.2;
        const broken = ((i >> b) & 1) === 1;
        ctx.globalAlpha = 0.85;
        if (broken) {
          ctx.beginPath();
          ctx.moveTo(-11, -r);
          ctx.lineTo(-2.5, -r);
          ctx.moveTo(2.5, -r);
          ctx.lineTo(11, -r);
          ctx.stroke();
        } else {
          ctx.beginPath();
          ctx.moveTo(-11, -r);
          ctx.lineTo(11, -r);
          ctx.stroke();
        }
      }
      ctx.restore();
    }

    // Octagonal star frame & inner seal circle
    ctx.globalAlpha = 0.56;
    ctx.lineWidth = 1.6;
    for (let pass = 0; pass < 2; pass++) {
      ctx.beginPath();
      for (let k = 0; k <= 4; k++) {
        const a = (k / 4) * Math.PI * 2 + pass * (Math.PI / 4);
        const x = cx + Math.cos(a) * 90;
        const y = cy + Math.sin(a) * 90;
        if (k === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();
    }

    ctx.globalAlpha = 0.65;
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.arc(cx, cy, 62, 0, Math.PI * 2);
    ctx.stroke();
  } else if (kind === 'inner') {
    canvas.width = 192;
    canvas.height = 192;
    const ctx = canvas.getContext('2d')!;
    const cx = 96;
    const cy = 96;
    ctx.clearRect(0, 0, 192, 192);
    ctx.strokeStyle = 'rgba(255,255,255,0.92)';
    ctx.fillStyle = 'rgba(255,255,255,0.9)';

    ctx.lineWidth = 2.4;
    ctx.globalAlpha = 0.88;
    ctx.beginPath();
    ctx.arc(cx, cy, 84, 0, Math.PI * 2);
    ctx.stroke();

    // 6-point hexagram + lotus tips
    ctx.lineWidth = 1.8;
    ctx.globalAlpha = 0.72;
    for (let p = 0; p < 2; p++) {
      ctx.beginPath();
      for (let k = 0; k <= 3; k++) {
        const a = (k / 3) * Math.PI * 2 + p * (Math.PI / 3);
        const x = cx + Math.cos(a) * 78;
        const y = cy + Math.sin(a) * 78;
        if (k === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();
    }

    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(a);
      ctx.globalAlpha = 0.55;
      ctx.beginPath();
      ctx.moveTo(0, -40);
      ctx.quadraticCurveTo(14, -60, 0, -82);
      ctx.quadraticCurveTo(-14, -60, 0, -40);
      ctx.stroke();
      ctx.restore();
    }
  } else if (kind === 'blade') {
    canvas.width = 64;
    canvas.height = 192;
    const ctx = canvas.getContext('2d')!;
    ctx.clearRect(0, 0, 64, 192);

    const grad = ctx.createRadialGradient(32, 96, 4, 32, 96, 86);
    grad.addColorStop(0, 'rgba(255,255,255,0.95)');
    grad.addColorStop(0.45, 'rgba(255,255,255,0.48)');
    grad.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(32, 8);
    ctx.quadraticCurveTo(54, 96, 32, 184);
    ctx.quadraticCurveTo(10, 96, 32, 8);
    ctx.fill();

    ctx.strokeStyle = 'rgba(255,255,255,0.96)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(32, 16);
    ctx.lineTo(32, 176);
    ctx.stroke();
  } else {
    canvas.width = 64;
    canvas.height = 128;
    const ctx = canvas.getContext('2d')!;
    ctx.clearRect(0, 0, 64, 128);
    const grad = ctx.createLinearGradient(0, 0, 0, 128);
    grad.addColorStop(0, 'rgba(255,255,255,0)');
    grad.addColorStop(0.32, 'rgba(255,255,255,0.22)');
    grad.addColorStop(0.75, 'rgba(255,255,255,0.62)');
    grad.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 64, 128);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.needsUpdate = true;
  ceremonyTexCache[kind] = tex;
  return tex;
}

export function buildCeremonyFxGroup(): THREE.Group {
  const g = new THREE.Group();

  const outerMat = new THREE.MeshBasicMaterial({
    map: getCeremonyTexture('outer'),
    color: 0xffd26a,
    transparent: true,
    opacity: 0.78,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
  });
  const sealOuter = new THREE.Mesh(new THREE.PlaneGeometry(1.36, 1.36), outerMat);
  sealOuter.rotation.x = -Math.PI / 2;
  sealOuter.position.y = 0.028;
  sealOuter.renderOrder = 3;
  g.add(sealOuter);

  const innerMat = new THREE.MeshBasicMaterial({
    map: getCeremonyTexture('inner'),
    color: 0x8ef2dc,
    transparent: true,
    opacity: 0.72,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
  });
  const sealInner = new THREE.Mesh(new THREE.PlaneGeometry(0.92, 0.92), innerMat);
  sealInner.rotation.x = -Math.PI / 2;
  sealInner.position.y = 0.06;
  sealInner.renderOrder = 4;
  g.add(sealInner);

  const veilMat = new THREE.MeshBasicMaterial({
    map: getCeremonyTexture('veil'),
    color: 0xffe49a,
    transparent: true,
    opacity: 0.14,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
  });
  const veil = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.25, 1.18, 16, 1, true), veilMat);
  veil.position.y = 0.62;
  veil.renderOrder = 4;
  g.add(veil);

  const bladeGeo = new THREE.PlaneGeometry(0.13, 0.5);
  const bladeMat = new THREE.MeshBasicMaterial({
    map: getCeremonyTexture('blade'),
    color: 0xffdf86,
    transparent: true,
    opacity: 0.68,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
  });
  const blades: THREE.Mesh[] = [];
  for (let k = 0; k < 4; k++) {
    const blade = new THREE.Mesh(bladeGeo, bladeMat);
    blade.rotation.order = 'YXZ';
    blade.renderOrder = 5;
    g.add(blade);
    blades.push(blade);
  }

  g.userData = {
    sealOuter,
    outerMat,
    sealInner,
    innerMat,
    veil,
    veilMat,
    blades,
    bladeMat,
    orbitPhase: 0,
    hoverPhase: 0,
  };
  g.visible = false;
  return g;
}

export function buildCeremonyFinishFxGroup(): THREE.Group {
  const g = new THREE.Group();

  const shockMat = new THREE.MeshBasicMaterial({
    map: getCeremonyTexture('outer'),
    color: 0xffdf80,
    transparent: true,
    opacity: 0.9,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
  });
  const shockSeal = new THREE.Mesh(new THREE.PlaneGeometry(1.9, 1.9), shockMat);
  shockSeal.rotation.x = -Math.PI / 2;
  shockSeal.position.y = 0.035;
  shockSeal.renderOrder = 4;
  g.add(shockSeal);

  const pillarMat = new THREE.MeshBasicMaterial({
    map: getCeremonyTexture('veil'),
    color: 0xffdf80,
    transparent: true,
    opacity: 0.55,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
  });
  const pillar = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.42, 4.2, 16, 1, true), pillarMat);
  pillar.position.y = 2.1;
  pillar.renderOrder = 5;
  g.add(pillar);

  const haloMat = new THREE.MeshBasicMaterial({
    map: getCeremonyTexture('inner'),
    color: 0xffffff,
    transparent: true,
    opacity: 0.9,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
  });
  const ascendHalo = new THREE.Mesh(new THREE.PlaneGeometry(1.24, 1.24), haloMat);
  ascendHalo.rotation.x = -Math.PI / 2;
  ascendHalo.renderOrder = 5;
  g.add(ascendHalo);

  const crownMat = new THREE.MeshBasicMaterial({
    map: getCeremonyTexture('inner'),
    color: 0xfff3c4,
    transparent: true,
    opacity: 0.85,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
  });
  const crownHalo = new THREE.Mesh(new THREE.PlaneGeometry(1.08, 1.08), crownMat);
  crownHalo.rotation.order = 'YXZ';
  crownHalo.renderOrder = 6;
  g.add(crownHalo);

  const wingGeo = new THREE.PlaneGeometry(0.16, 0.64);
  const wingMat = new THREE.MeshBasicMaterial({
    map: getCeremonyTexture('blade'),
    color: 0xffdf80,
    transparent: true,
    opacity: 0.9,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
  });
  const wingBlades: THREE.Mesh[] = [];
  for (let k = 0; k < 6; k++) {
    const wb = new THREE.Mesh(wingGeo, wingMat);
    wb.rotation.order = 'YXZ';
    wb.renderOrder = 6;
    g.add(wb);
    wingBlades.push(wb);
  }

  g.userData = {
    shockSeal,
    shockMat,
    pillar,
    pillarMat,
    ascendHalo,
    haloMat,
    crownHalo,
    crownMat,
    wingBlades,
    wingMat,
  };
  g.visible = false;
  return g;
}
