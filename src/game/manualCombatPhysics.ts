import type { SkillSlotKey } from '../types/game';

/**
 * Centralized Physics & Frame-Based Combat Configuration (60 FPS baseline).
 * Tune these values to adjust character weight, braking inertia, turn-around pivot feel,
 * attack Startup/Active/Recovery windows, hitstop freeze frames, screen shake, and input buffering.
 */
export const COMBAT_PHYSICS_CONFIG = {
  FPS: 60,
  FRAME_SEC: 1 / 60,

  // --- Weighted Isometric Movement ---
  // Acceleration / Friction expressed as speed-normalized rates (1/s) plus minimum base floors (units/s^2)
  // so movement feels consistently weighty across Sect/Raid/Tower and Eclipse Isle speeds.
  ACCELERATION_RATE: 8.2,
  ACCELERATION_MIN: 12.0,
  FRICTION_RATE: 10.6,
  FRICTION_MIN: 15.0,
  AIR_ACCELERATION_RATE: 4.8,
  AIR_ACCELERATION_MIN: 7.2,
  AIR_FRICTION_RATE: 2.2,
  AIR_FRICTION_MIN: 3.2,
  COMBAT_LOCK_FRICTION_RATE: 16.5,
  COMBAT_LOCK_FRICTION_MIN: 24.0,

  // Turn-around Pivot Lag when sharply reversing direction at speed
  TURN_AROUND_THRESHOLD_DOT: -0.42, // cos(~115 deg)
  TURN_MIN_SPEED_RATIO: 0.55,
  TURN_LAG_FRAMES: 6, // 6 frames (~100ms) plant & brake before reversing
  TURN_BRAKE_FRICTION_RATE: 18.0,
  TURN_BRAKE_FRICTION_MIN: 26.0,

  // 8-direction Isometric Input & Deadzone
  ISOMETRIC_INPUT_DEADZONE: 0.08,
  ISOMETRIC_8WAY_CARDINAL_ASSIST: 0.14, // subtle magnetic assist near exact 8-way diagonals/cardinals

  // --- Frame-Based Combat & Game Feel (60 FPS) ---
  HITSTOP_LIGHT_FRAMES: 4,
  HITSTOP_HEAVY_FRAMES: 5,
  HITSTOP_SPECIAL_FRAMES: 6,
  BUFFER_WINDOW_FRAMES: 10, // ~167ms input buffer
  LATE_RECOVERY_DASH_CANCEL_FRAC: 0.45, // allow buffered dash/guard cancel in last 55% of recovery

  // Micro Screen Shake
  SHAKE_DECAY: 7.8,
  SHAKE_WORLD_OFFSET_SCALE: 0.24,
  SHAKE_MAX: 0.85,
} as const;

export type ManualCombatPhase = 'idle' | 'startup' | 'active' | 'recovery';
export type ManualBufferedAction = 'attack' | 'skill' | 'guard' | 'dash';

export interface AttackPhaseSpec {
  startupFrames: number;
  activeFrames: number;
  recoveryFrames: number;
  startupDur: number;
  activeDur: number;
  recoveryDur: number;
  totalDur: number;
  /** Normalized progress [0..1] when Active strike resolution triggers */
  hitAt: number;
  /** Normalized progress [0..1] when Active phase ends and Recovery begins */
  activeEndAt: number;
  /** Forward lunge burst speed (units/s) applied along facing yaw at start of Active */
  lungeSpeed: number;
  /** Hitstop freeze frames (60 FPS) on contact */
  hitstopFrames: number;
  /** Micro camera shake intensity on contact */
  shakeAmt: number;
}

export const ATTACK_PHASE_PRESETS = {
  light: {
    startupFrames: 7,
    activeFrames: 5,
    recoveryFrames: 11,
    lungeSpeed: 2.35,
    hitstopFrames: COMBAT_PHYSICS_CONFIG.HITSTOP_LIGHT_FRAMES,
    shakeAmt: 0.042,
  },
  heavy: {
    startupFrames: 12,
    activeFrames: 6,
    recoveryFrames: 16,
    lungeSpeed: 3.1,
    hitstopFrames: COMBAT_PHYSICS_CONFIG.HITSTOP_HEAVY_FRAMES,
    shakeAmt: 0.068,
  },
  charged: {
    startupFrames: 11,
    activeFrames: 7,
    recoveryFrames: 15,
    lungeSpeed: 3.35,
    hitstopFrames: COMBAT_PHYSICS_CONFIG.HITSTOP_SPECIAL_FRAMES,
    shakeAmt: 0.1,
  },
  s1: {
    startupFrames: 8,
    activeFrames: 6,
    recoveryFrames: 12,
    lungeSpeed: 2.65,
    hitstopFrames: COMBAT_PHYSICS_CONFIG.HITSTOP_HEAVY_FRAMES,
    shakeAmt: 0.055,
  },
  s2: {
    startupFrames: 11,
    activeFrames: 7,
    recoveryFrames: 15,
    lungeSpeed: 3.05,
    hitstopFrames: COMBAT_PHYSICS_CONFIG.HITSTOP_HEAVY_FRAMES,
    shakeAmt: 0.09,
  },
  ult: {
    startupFrames: 14,
    activeFrames: 8,
    recoveryFrames: 17,
    lungeSpeed: 3.5,
    hitstopFrames: COMBAT_PHYSICS_CONFIG.HITSTOP_SPECIAL_FRAMES,
    shakeAmt: 0.16,
  },
} as const;

export function resolveAttackPhaseSpec(
  moveId: number,
  skillSlot?: SkillSlotKey,
  isCharged?: boolean,
  isFinisher?: boolean,
  animScale = 1
): AttackPhaseSpec {
  const preset = isCharged
    ? ATTACK_PHASE_PRESETS.charged
    : skillSlot === 'ult'
    ? ATTACK_PHASE_PRESETS.ult
    : skillSlot === 's2'
    ? ATTACK_PHASE_PRESETS.s2
    : skillSlot === 's1'
    ? ATTACK_PHASE_PRESETS.s1
    : isFinisher || moveId === 2 || moveId === 4 || moveId === 5
    ? ATTACK_PHASE_PRESETS.heavy
    : ATTACK_PHASE_PRESETS.light;

  const scale = Math.max(0.62, Math.min(1.45, animScale));
  const startupDur = preset.startupFrames * COMBAT_PHYSICS_CONFIG.FRAME_SEC * scale;
  const activeDur = preset.activeFrames * COMBAT_PHYSICS_CONFIG.FRAME_SEC * scale;
  const recoveryDur = preset.recoveryFrames * COMBAT_PHYSICS_CONFIG.FRAME_SEC * scale;
  const totalDur = Math.max(0.16, startupDur + activeDur + recoveryDur);

  return {
    startupFrames: preset.startupFrames,
    activeFrames: preset.activeFrames,
    recoveryFrames: preset.recoveryFrames,
    startupDur,
    activeDur,
    recoveryDur,
    totalDur,
    hitAt: startupDur / totalDur,
    activeEndAt: (startupDur + activeDur) / totalDur,
    lungeSpeed: preset.lungeSpeed,
    hitstopFrames: preset.hitstopFrames,
    shakeAmt: preset.shakeAmt,
  };
}

export function evalCombatPhaseFromProgress(
  pp: number,
  hitAt: number,
  activeEndAt: number
): ManualCombatPhase {
  if (pp < hitAt) return 'startup';
  if (pp < activeEndAt) return 'active';
  return 'recovery';
}

/**
 * Projects 2D joystick/keyboard input (joyX, joyY) onto 3D world (moveX, moveZ)
 * aligned to the isometric camera azimuth `az`, with crisp 8-direction sector stabilization.
 */
export function projectIsometricJoystick(
  joyX: number,
  joyY: number,
  az: number
): { joyX: number; joyY: number; moveX: number; moveZ: number } {
  const len = Math.hypot(joyX, joyY);
  if (len < COMBAT_PHYSICS_CONFIG.ISOMETRIC_INPUT_DEADZONE) {
    return { joyX: 0, joyY: 0, moveX: 0, moveZ: 0 };
  }
  const clampedLen = Math.min(1, len);
  let nx = joyX / len;
  let ny = joyY / len;

  // Gentle 8-direction isometric magnetic assist near cardinals/diagonals
  const angle = Math.atan2(ny, nx);
  const sectorStep = Math.PI / 4;
  const nearestSector = Math.round(angle / sectorStep) * sectorStep;
  const angDiff = nearestSector - angle;
  if (Math.abs(angDiff) <= COMBAT_PHYSICS_CONFIG.ISOMETRIC_8WAY_CARDINAL_ASSIST) {
    const assistBlend =
      1 - Math.abs(angDiff) / COMBAT_PHYSICS_CONFIG.ISOMETRIC_8WAY_CARDINAL_ASSIST;
    const snapped = angle + angDiff * assistBlend * 0.55;
    nx = Math.cos(snapped);
    ny = Math.sin(snapped);
  }

  const jx = nx * clampedLen;
  const jy = ny * clampedLen;
  const c = Math.cos(az);
  const s = Math.sin(az);
  return {
    joyX: jx,
    joyY: jy,
    moveX: jx * c + jy * s,
    moveZ: -jx * s + jy * c,
  };
}

function moveVec2Toward(
  vx: number,
  vz: number,
  tx: number,
  tz: number,
  maxDelta: number
): { vx: number; vz: number } {
  const dx = tx - vx;
  const dz = tz - vz;
  const dist = Math.hypot(dx, dz);
  if (dist <= maxDelta || dist < 1e-6) {
    return { vx: tx, vz: tz };
  }
  const inv = maxDelta / dist;
  return {
    vx: vx + dx * inv,
    vz: vz + dz * inv,
  };
}

export interface WeightedMoveInput {
  vx: number;
  vz: number;
  inputX: number;
  inputZ: number;
  maxSpeed: number;
  isAirborne: boolean;
  isCombatLocked: boolean;
  turnLagT: number;
  dt: number;
}

export interface WeightedMoveResult {
  vx: number;
  vz: number;
  turnLagT: number;
  pivoting: boolean;
}

/**
 * Weighted Isometric Movement physics step:
 * - Separate ground & air Acceleration / Friction (realistic braking distance, no ice skating)
 * - Turn-around Pivot Lag when reversing > ~115 deg at high speed
 * - Firm foot-planting friction while locked in attack Startup / Recovery
 */
export function stepWeightedIsometricMovement(
  m: WeightedMoveInput
): WeightedMoveResult {
  const safeDt = Math.max(0, Math.min(0.05, m.dt));
  let { vx, vz, turnLagT } = m;

  if (m.isCombatLocked) {
    turnLagT = 0;
    const lockDecel = Math.max(
      COMBAT_PHYSICS_CONFIG.COMBAT_LOCK_FRICTION_MIN,
      m.maxSpeed * COMBAT_PHYSICS_CONFIG.COMBAT_LOCK_FRICTION_RATE
    );
    const next = moveVec2Toward(vx, vz, 0, 0, lockDecel * safeDt);
    return { vx: next.vx, vz: next.vz, turnLagT: 0, pivoting: false };
  }

  const inMag = Math.hypot(m.inputX, m.inputZ);
  if (inMag > 0.04 && m.maxSpeed > 0.001) {
    const clampMag = Math.min(1, inMag);
    const dirX = m.inputX / inMag;
    const dirZ = m.inputZ / inMag;
    const curSpd = Math.hypot(vx, vz);

    if (
      !m.isAirborne &&
      turnLagT <= 0 &&
      curSpd >= m.maxSpeed * COMBAT_PHYSICS_CONFIG.TURN_MIN_SPEED_RATIO
    ) {
      const dot = (vx / curSpd) * dirX + (vz / curSpd) * dirZ;
      if (dot <= COMBAT_PHYSICS_CONFIG.TURN_AROUND_THRESHOLD_DOT) {
        turnLagT =
          COMBAT_PHYSICS_CONFIG.TURN_LAG_FRAMES * COMBAT_PHYSICS_CONFIG.FRAME_SEC;
      }
    }

    if (turnLagT > 0) {
      turnLagT = Math.max(0, turnLagT - safeDt);
      const brakeDecel = Math.max(
        COMBAT_PHYSICS_CONFIG.TURN_BRAKE_FRICTION_MIN,
        m.maxSpeed * COMBAT_PHYSICS_CONFIG.TURN_BRAKE_FRICTION_RATE
      );
      const braked = moveVec2Toward(vx, vz, 0, 0, brakeDecel * safeDt);
      return { vx: braked.vx, vz: braked.vz, turnLagT, pivoting: true };
    }

    const tgtVx = dirX * m.maxSpeed * clampMag;
    const tgtVz = dirZ * m.maxSpeed * clampMag;
    const accel = m.isAirborne
      ? Math.max(
          COMBAT_PHYSICS_CONFIG.AIR_ACCELERATION_MIN,
          m.maxSpeed * COMBAT_PHYSICS_CONFIG.AIR_ACCELERATION_RATE
        )
      : Math.max(
          COMBAT_PHYSICS_CONFIG.ACCELERATION_MIN,
          m.maxSpeed * COMBAT_PHYSICS_CONFIG.ACCELERATION_RATE
        );
    const next = moveVec2Toward(vx, vz, tgtVx, tgtVz, accel * safeDt);
    return { vx: next.vx, vz: next.vz, turnLagT: 0, pivoting: false };
  }

  turnLagT = 0;
  const friction = m.isAirborne
    ? Math.max(
        COMBAT_PHYSICS_CONFIG.AIR_FRICTION_MIN,
        Math.max(m.maxSpeed, 1.48) * COMBAT_PHYSICS_CONFIG.AIR_FRICTION_RATE
      )
    : Math.max(
        COMBAT_PHYSICS_CONFIG.FRICTION_MIN,
        Math.max(m.maxSpeed, 1.48) * COMBAT_PHYSICS_CONFIG.FRICTION_RATE
      );
  const stopped = moveVec2Toward(vx, vz, 0, 0, friction * safeDt);
  return {
    vx: Math.abs(stopped.vx) < 0.015 ? 0 : stopped.vx,
    vz: Math.abs(stopped.vz) < 0.015 ? 0 : stopped.vz,
    turnLagT: 0,
    pivoting: false,
  };
}

export interface ManualBufferHost {
  bufferedAction: ManualBufferedAction | null;
  bufferedSkillIdx: number;
  bufferT: number;
  reqAtkT: number;
  reqSkillIdx: number;
  reqSkillT: number;
  reqGuardT: number;
  combatPhase: ManualCombatPhase;
  hitstopT: number;
  hitstopMaxT: number;
}

export function queueManualBuffer(
  mc: ManualBufferHost,
  action: ManualBufferedAction,
  skillIdx = -1
): void {
  const baseWinSec =
    COMBAT_PHYSICS_CONFIG.BUFFER_WINDOW_FRAMES * COMBAT_PHYSICS_CONFIG.FRAME_SEC;
  const winSec =
    action === 'skill' || action === 'guard' ? Math.max(baseWinSec, 0.38) : baseWinSec;
  mc.bufferedAction = action;
  mc.bufferedSkillIdx = action === 'skill' ? skillIdx : -1;
  mc.bufferT = winSec;
  if (action === 'attack') {
    mc.reqAtkT = winSec;
  } else if (action === 'skill') {
    mc.reqSkillIdx = skillIdx;
    mc.reqSkillT = winSec;
  } else if (action === 'guard') {
    mc.reqGuardT = winSec;
  }
}

export function clearManualBuffer(mc: ManualBufferHost): void {
  mc.bufferedAction = null;
  mc.bufferedSkillIdx = -1;
  mc.bufferT = 0;
  mc.reqAtkT = 0;
  mc.reqSkillT = 0;
  mc.reqGuardT = 0;
}

export function triggerManualHitstop(mc: ManualBufferHost, frames: number): void {
  const dur = Math.max(0, frames) * COMBAT_PHYSICS_CONFIG.FRAME_SEC;
  if (dur > mc.hitstopT) {
    mc.hitstopT = dur;
    mc.hitstopMaxT = dur;
  }
}
