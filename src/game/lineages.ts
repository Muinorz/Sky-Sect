import { LN, type LineageDef } from './constants';

export const STEWARD_LINEAGE_ID = 5;

export interface LineageSpec extends LineageDef {
  id: number;
  isNew?: boolean;
}

export const LINEAGE_SPECS: LineageSpec[] = LN.map((def, id) => ({
  ...def,
  id,
  isNew: id === 12,
}));

export function hasLineage(ln?: number | null): ln is number {
  return typeof ln === 'number' && Number.isInteger(ln) && ln >= 0 && ln < LINEAGE_SPECS.length;
}

export function isStewardLineage(ln?: number | null): boolean {
  return ln === STEWARD_LINEAGE_ID;
}

export function getLineageSpec(ln: number): LineageSpec {
  return hasLineage(ln) ? LINEAGE_SPECS[ln] : LINEAGE_SPECS[0];
}

export function getLineageColorHex(ln: number, fallback = 0xffffff): number {
  return hasLineage(ln) ? LINEAGE_SPECS[ln].c : fallback;
}

export function getLineageColorCss(ln: number, fallback = '#ffd23a'): string {
  return hasLineage(ln)
    ? `#${LINEAGE_SPECS[ln].c.toString(16).padStart(6, '0')}`
    : fallback;
}
