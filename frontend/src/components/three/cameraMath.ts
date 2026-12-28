import {
  getRoom,
  type CameraPose,
  type RoomId,
  type Vec3Tuple,
} from "../../spatial";

/** Euclidean distance threshold (world units) for camera position & look-at arrival. */
export const CAMERA_ARRIVAL_EPSILON = 0.03;

/** Field-of-view threshold (degrees) for arrival completion. */
export const CAMERA_FOV_EPSILON = 0.05;

/** Default frame-rate-independent exponential damping speed. */
export const DEFAULT_DAMPING_SPEED = 5.0;

/** Maximum frame delta (seconds) to protect damping against tab-switch or GC stalls. */
export const MAX_CAMERA_FRAME_DELTA = 0.05;

/** Maximum world-space offset magnitude applied by pointer parallax on any axis. */
export const MAX_PARALLAX_OFFSET = 0.6;

const MIN_CAMERA_FOV = 20;
const MAX_CAMERA_FOV = 85;
const FALLBACK_CAMERA_FOV = 42;
const VERTICAL_PARALLAX_RATIO = 0.65;

export interface CameraMotionStepParams {
  /** Mutable live camera position tuple — updated in place. */
  readonly cameraPosition: [number, number, number];
  /** Mutable live camera look-at tuple — updated in place. */
  readonly cameraLookAt: [number, number, number];
  /** Authoritative target position (typically `spatialRuntime.targetPosition`). */
  readonly targetPosition: Vec3Tuple;
  /** Authoritative target look-at (typically `spatialRuntime.targetLookAt`). */
  readonly targetLookAt: Vec3Tuple;
  /** Current camera FOV in degrees. */
  readonly currentFov: number;
  /** Authoritative target FOV in degrees (typically `spatialRuntime.targetFov`). */
  readonly targetFov: number;
  /** Current normalized transition progress in [0, 1]. */
  readonly transitionProgress: number;
  /** Frame delta time in seconds. */
  readonly deltaSeconds: number;
  /** Snap immediately without interpolation (reduced motion or instant mode). */
  readonly instant: boolean;
  /** Exponential damping rate (defaults to `DEFAULT_DAMPING_SPEED`). */
  readonly dampingSpeed?: number;
}

export interface CameraMotionStepResult {
  readonly fov: number;
  readonly transitionProgress: number;
  readonly arrived: boolean;
}

function clamp(value: number, min: number, max: number): number {
  if (!Number.isFinite(value)) return min;
  return Math.max(min, Math.min(max, value));
}

function clampFov(fov: number): number {
  if (!Number.isFinite(fov)) return FALLBACK_CAMERA_FOV;
  return Math.max(MIN_CAMERA_FOV, Math.min(MAX_CAMERA_FOV, fov));
}

function sanitizeTuple(
  current: [number, number, number],
  fallback: Vec3Tuple,
): void {
  if (!Number.isFinite(current[0])) current[0] = fallback[0];
  if (!Number.isFinite(current[1])) current[1] = fallback[1];
  if (!Number.isFinite(current[2])) current[2] = fallback[2];
}

function distanceBetween(a: Vec3Tuple, b: Vec3Tuple): number {
  const dx = b[0] - a[0];
  const dy = b[1] - a[1];
  const dz = b[2] - a[2];
  return Math.sqrt(dx * dx + dy * dy + dz * dz);
}

/**
 * Resolves the authoritative camera pose for a spatial node from `vesselGraph`.
 * Falls back to `establishingCamera` when the node has no `consoleCamera`.
 */
export function resolveNodeCameraPose(
  roomId: RoomId,
  consoleOpen: boolean,
): CameraPose {
  const room = getRoom(roomId);
  if (consoleOpen && room.consoleCamera !== null) {
    return room.consoleCamera;
  }
  return room.establishingCamera;
}

/**
 * Advances camera position, look-at target, FOV, and transition progress by one
 * frame using frame-rate-independent exponential damping.
 *
 * Mutates `params.cameraPosition` and `params.cameraLookAt` in place to avoid
 * per-frame allocations in R3F `useFrame` loops.
 */
export function stepCameraMotion(
  params: CameraMotionStepParams,
): CameraMotionStepResult {
  const {
    cameraPosition,
    cameraLookAt,
    targetPosition,
    targetLookAt,
    currentFov,
    targetFov,
    transitionProgress,
    deltaSeconds,
    instant,
    dampingSpeed,
  } = params;

  const safeTargetFov = clampFov(targetFov);
  const safeCurrentFov = Number.isFinite(currentFov)
    ? clampFov(currentFov)
    : safeTargetFov;

  sanitizeTuple(cameraPosition, targetPosition);
  sanitizeTuple(cameraLookAt, targetLookAt);

  if (instant) {
    cameraPosition[0] = targetPosition[0];
    cameraPosition[1] = targetPosition[1];
    cameraPosition[2] = targetPosition[2];
    cameraLookAt[0] = targetLookAt[0];
    cameraLookAt[1] = targetLookAt[1];
    cameraLookAt[2] = targetLookAt[2];
    return {
      fov: safeTargetFov,
      transitionProgress: 1,
      arrived: true,
    };
  }

  const dt = clamp(deltaSeconds, 0, MAX_CAMERA_FRAME_DELTA);
  const speed =
    dampingSpeed !== undefined &&
    Number.isFinite(dampingSpeed) &&
    dampingSpeed > 0
      ? dampingSpeed
      : DEFAULT_DAMPING_SPEED;

  const alpha = 1 - Math.exp(-dt * speed);

  cameraPosition[0] += (targetPosition[0] - cameraPosition[0]) * alpha;
  cameraPosition[1] += (targetPosition[1] - cameraPosition[1]) * alpha;
  cameraPosition[2] += (targetPosition[2] - cameraPosition[2]) * alpha;

  cameraLookAt[0] += (targetLookAt[0] - cameraLookAt[0]) * alpha;
  cameraLookAt[1] += (targetLookAt[1] - cameraLookAt[1]) * alpha;
  cameraLookAt[2] += (targetLookAt[2] - cameraLookAt[2]) * alpha;

  const nextFov = safeCurrentFov + (safeTargetFov - safeCurrentFov) * alpha;

  const posDist = distanceBetween(cameraPosition, targetPosition);
  const lookDist = distanceBetween(cameraLookAt, targetLookAt);
  const fovDiff = Math.abs(safeTargetFov - nextFov);

  if (
    posDist <= CAMERA_ARRIVAL_EPSILON &&
    lookDist <= CAMERA_ARRIVAL_EPSILON &&
    fovDiff <= CAMERA_FOV_EPSILON
  ) {
    cameraPosition[0] = targetPosition[0];
    cameraPosition[1] = targetPosition[1];
    cameraPosition[2] = targetPosition[2];
    cameraLookAt[0] = targetLookAt[0];
    cameraLookAt[1] = targetLookAt[1];
    cameraLookAt[2] = targetLookAt[2];
    return {
      fov: safeTargetFov,
      transitionProgress: 1,
      arrived: true,
    };
  }

  const prevProgress = clamp(transitionProgress, 0, 1);
  const nextProgress = Math.min(0.999, prevProgress + (1 - prevProgress) * alpha);

  return {
    fov: nextFov,
    transitionProgress: nextProgress,
    arrived: false,
  };
}

/**
 * Computes a bounded world-space pointer parallax offset into a preallocated
 * `[x, y, z]` tuple. Safe against NaN or oversized scale values.
 */
export function computeParallaxOffset(
  pointerNdc: { readonly x: number; readonly y: number },
  scale: number,
  out: [number, number, number],
): void {
  if (!Number.isFinite(scale) || scale <= 0) {
    out[0] = 0;
    out[1] = 0;
    out[2] = 0;
    return;
  }

  const nx = clamp(pointerNdc.x, -1, 1);
  const ny = clamp(pointerNdc.y, -1, 1);
  const boundedScale = Math.min(scale, MAX_PARALLAX_OFFSET);

  out[0] = clamp(nx * boundedScale, -MAX_PARALLAX_OFFSET, MAX_PARALLAX_OFFSET);
  out[1] = clamp(
    -ny * boundedScale * VERTICAL_PARALLAX_RATIO,
    -MAX_PARALLAX_OFFSET,
    MAX_PARALLAX_OFFSET,
  );
  out[2] = 0;
}
