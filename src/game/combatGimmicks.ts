export type ActiveGroundZoneKind = 'fire_pool' | 'storm_field' | 'seal_bell' | 'herb_mist';
export type ActiveCompanionKind = 'turret' | 'drone' | 'swords';

export interface ActiveGroundZone {
  id: string;
  kind: ActiveGroundZoneKind;
  islandKey: string;
  ownerVsIdx: number;
  x: number;
  y: number;
  z: number;
  radius: number;
  rem: number;
  tickCd: number;
  power: number;
}

export interface ActiveCompanion {
  id: string;
  kind: ActiveCompanionKind;
  islandKey: string;
  ownerVsIdx: number;
  x: number;
  y: number;
  z: number;
  rem: number;
  fireCd: number;
  power: number;
}

export function pointToSegmentDistSq(
  px: number,
  pz: number,
  ax: number,
  az: number,
  bx: number,
  bz: number
): number {
  const abx = bx - ax;
  const abz = bz - az;
  const lenSq = abx * abx + abz * abz;
  if (lenSq <= 0.0001) {
    const dx = px - ax;
    const dz = pz - az;
    return dx * dx + dz * dz;
  }
  const t = Math.max(0, Math.min(1, ((px - ax) * abx + (pz - az) * abz) / lenSq));
  const cx = ax + abx * t;
  const cz = az + abz * t;
  const dx = px - cx;
  const dz = pz - cz;
  return dx * dx + dz * dz;
}

export function upsertGroundZone(
  list: ActiveGroundZone[],
  zone: ActiveGroundZone
): void {
  const idx = list.findIndex((z) => z.id === zone.id);
  if (idx >= 0) {
    list[idx] = zone;
  } else {
    if (list.length >= 16) list.shift();
    list.push(zone);
  }
}

export function upsertCompanion(
  list: ActiveCompanion[],
  comp: ActiveCompanion
): void {
  const idx = list.findIndex((c) => c.id === comp.id);
  if (idx >= 0) {
    list[idx] = comp;
  } else {
    if (list.length >= 12) list.shift();
    list.push(comp);
  }
}
