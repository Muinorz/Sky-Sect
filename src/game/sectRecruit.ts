import {
  RECRUIT_PITY_IMMORTAL,
  RECRUIT_PITY_RARE,
  rollDiscipleGrade,
  type DiscipleGrade,
} from './constants';
import type {
  DiscipleData,
  RecruitBoardState,
  RecruitCandidate,
  RecruitFocus,
  SectState,
  VillagerEntity,
} from '../types/game';

export interface RecruitBoardContext {
  st: SectState;
  q: number;
  vs: VillagerEntity[];
  rollRandomDisciple: (
    minRarity?: 0 | 1,
    allowRare?: boolean,
    focus?: RecruitFocus,
    extraUsed?: Set<string>
  ) => DiscipleData;
  createNoviceDisciple: (
    idxHint?: number,
    extraUsed?: Set<string>,
    forcedGrade?: DiscipleGrade
  ) => DiscipleData;
}

export function getCandidateHireCostHelper(rarity: number): number {
  return [50, 75, 110, 180][Math.max(0, Math.min(3, rarity | 0))] ?? 50;
}

export function ensureRecruitBoardHelper(ctx: RecruitBoardContext): RecruitBoardState {
  if (!ctx.st.recruit || !Array.isArray(ctx.st.recruit.pool)) {
    ctx.st.recruit = {
      pool: [],
      freePicks: 0,
      pity: 0,
      focus: 'any',
    };
  }
  const board = ctx.st.recruit;
  if (!board.focus) board.focus = 'any';
  if (!Number.isFinite(board.pity)) board.pity = 0;
  if (!Number.isFinite(board.freePicks)) board.freePicks = 0;

  if (board.pool.length < 3) {
    const used = new Set(board.pool.map((c) => c.d.name).filter(Boolean) as string[]);
    while (board.pool.length < 3) {
      const d = ctx.rollRandomDisciple(0, true, board.focus, used);
      if (d.name) used.add(d.name);
      board.pool.push({
        id: `rc_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`,
        d,
        locked: false,
        hired: false,
      });
    }
    if (ctx.q > 0 && !ctx.st.freeRecruitUsed && (board.freePicks || 0) <= 0) {
      board.freePicks = 1;
    }
  }
  return board;
}

export function setRecruitFocusHelper(ctx: RecruitBoardContext, focus: RecruitFocus): void {
  const board = ensureRecruitBoardHelper(ctx);
  board.focus = focus;
}

export function toggleCandidateLockHelper(ctx: RecruitBoardContext, candidateId: string): boolean {
  const board = ensureRecruitBoardHelper(ctx);
  const cand = board.pool.find((c) => c.id === candidateId);
  if (!cand || cand.hired) return false;
  cand.locked = !cand.locked;
  return cand.locked;
}

export function rollRecruitPoolHelper(
  ctx: RecruitBoardContext,
  mode: 'free' | 'coin' | 'ess'
): {
  rolled: RecruitCandidate[];
  hitPity: boolean;
  hitPityKind: 'immortal' | 'rare' | null;
} {
  const board = ensureRecruitBoardHelper(ctx);
  const replaceIndices: number[] = [];
  for (let i = 0; i < 3; i++) {
    const c = board.pool[i];
    if (!c || c.hired || !c.locked) {
      replaceIndices.push(i);
    }
  }
  if (replaceIndices.length === 0) {
    return { rolled: [], hitPity: false, hitPityKind: null };
  }

  let hitPityKind: 'immortal' | 'rare' | null = null;
  if (mode !== 'free') {
    const step = mode === 'ess' ? 2 : 1;
    const nextPity = (board.pity || 0) + step;
    if (nextPity >= RECRUIT_PITY_IMMORTAL) {
      hitPityKind = 'immortal';
      board.pity = 0;
    } else {
      if (nextPity % RECRUIT_PITY_RARE === 0) {
        hitPityKind = 'rare';
      }
      board.pity = nextPity;
    }
  }

  const used = new Set<string>();
  for (let i = 0; i < board.pool.length; i++) {
    if (!replaceIndices.includes(i) && board.pool[i]?.d.name) {
      used.add(board.pool[i].d.name!);
    }
  }
  for (const v of ctx.vs) {
    if (!v.wk && v.sx?.name) used.add(v.sx.name);
  }

  const rolled: RecruitCandidate[] = [];
  const highlightPos = replaceIndices[Math.floor(Math.random() * replaceIndices.length)];
  let rolledImmortal = false;

  for (const idx of replaceIndices) {
    const baseRoll = rollDiscipleGrade(mode, 0);
    let finalGrade: DiscipleGrade = baseRoll.grade;
    if (idx === highlightPos) {
      if (hitPityKind === 'immortal') {
        finalGrade = 3;
      } else if (hitPityKind === 'rare' && finalGrade < 2) {
        finalGrade = 2;
      }
    }
    if (finalGrade >= 3) rolledImmortal = true;

    const d = ctx.createNoviceDisciple(ctx.vs.length + idx, used, finalGrade);
    if (d.name) used.add(d.name);
    const cand: RecruitCandidate = {
      id: `rc_${Date.now().toString(36)}_${idx}_${Math.random().toString(36).slice(2, 6)}`,
      d,
      locked: false,
      hired: false,
      premium: mode === 'ess' || finalGrade >= 2,
    };
    board.pool[idx] = cand;
    rolled.push(cand);
  }

  if (rolledImmortal) {
    board.pity = 0;
  }
  board.freePicks = 1;
  return { rolled, hitPity: hitPityKind !== null, hitPityKind };
}
