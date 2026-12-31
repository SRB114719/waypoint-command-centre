import type { Project } from "../../../lib/api";
import type { CameraPose, Vec3Tuple } from "../../../spatial";
import { resolveNodeCameraPose } from "../cameraMath";

/** Local elevation (world units above chamber deck plate) of the holographic projection plane. */
export const CHAMBER_HOLO_CENTER_Y = 1.65;

/** Maximum orbital radius kept comfortably inside the 16 x 14 Navigation Chamber footprint. */
export const CHAMBER_MAX_ORBIT_RADIUS = 4.8;

const BASE_ORBIT_RADIUS = 1.45;
const DEFAULT_ORBIT_STEP = 0.9;
const PLANET_FOCUS_FOV = 36;
const DEFAULT_FOCUS_OFFSET_X = 1.55;
const DEFAULT_FOCUS_OFFSET_Y = 1.35;
const DEFAULT_FOCUS_OFFSET_Z = 2.55;
const PLANET_FOCUS_HORIZONTAL_DISTANCE = Math.hypot(
  DEFAULT_FOCUS_OFFSET_X,
  DEFAULT_FOCUS_OFFSET_Z,
);
/**
 * 3/4 inward-angled offset (radians) from the planet-to-center vector so the
 * camera stays inside the 16 x 4.8 x 14 Navigation Chamber for all orbital
 * angles while clearing the central holographic beacon.
 */
const PLANET_FOCUS_TANGENT_ANGLE = 0.55;

export interface ChamberPlanetLayout {
  readonly project: Project;
  readonly index: number;
  readonly orbitRadius: number;
  readonly localPosition: Vec3Tuple;
  readonly worldPosition: Vec3Tuple;
  readonly radius: number;
  readonly bodyColor: string;
  readonly accentColor: string;
}

export interface PlanetCameraTarget {
  readonly position: Vec3Tuple;
  readonly lookAt: Vec3Tuple;
  readonly fov: number;
}

const PLANET_BODY_COLORS: readonly string[] = [
  "#384658",
  "#2f3c4d",
  "#425062",
  "#324152",
];

/**
 * Restrained graphite/silver/icy-blue status color mapping for holographic
 * planetary instrumentation rings.
 */
export function getChamberPlanetStatusColor(status: string): string {
  switch (status) {
    case "completed":
      return "#a8e0f7";
    case "paused":
      return "#9aa7b8";
    case "archived":
      return "#586374";
    default:
      return "#7cc8e8";
  }
}

/**
 * Computes deterministic, room-scale orbital layouts for all projects inside
 * the Navigation Chamber, bounded strictly within `CHAMBER_MAX_ORBIT_RADIUS`
 * and translated by `chamberOrigin` for world-space camera targeting.
 */
export function computeChamberPlanetLayouts(
  projects: readonly Project[],
  chamberOrigin: Vec3Tuple,
): readonly ChamberPlanetLayout[] {
  if (projects.length === 0) {
    return [];
  }

  const step =
    projects.length <= 1
      ? 0
      : Math.min(
          DEFAULT_ORBIT_STEP,
          (CHAMBER_MAX_ORBIT_RADIUS - BASE_ORBIT_RADIUS) /
            (projects.length - 1),
        );

  const [ox, oy, oz] = chamberOrigin;

  return projects.map((project, index) => {
    const orbitRadius = BASE_ORBIT_RADIUS + index * step;
    const angle = index * 2.15 + 0.55;
    const localX = Math.cos(angle) * orbitRadius;
    const localY = CHAMBER_HOLO_CENTER_Y + (index % 2 === 0 ? 0.14 : -0.12);
    const localZ = Math.sin(angle) * orbitRadius;
    const radius = 0.26 + (index === 0 ? 0.04 : 0);

    return {
      project,
      index,
      orbitRadius,
      localPosition: [localX, localY, localZ],
      worldPosition: [ox + localX, oy + localY, oz + localZ],
      radius,
      bodyColor: PLANET_BODY_COLORS[index % PLANET_BODY_COLORS.length],
      accentColor: getChamberPlanetStatusColor(project.status),
    };
  });
}

/**
 * Computes a position-aware world-space camera focus target for a selected
 * planet inside the Navigation Chamber.
 *
 * Uses an inward-biased 3/4 horizontal offset relative to the chamber centre
 * so the camera remains comfortably inside the 16 x 4.8 x 14 room bounds for
 * every orbital radius and angle while preserving focus distance, FOV, and
 * `CameraDirector`'s OrbitControls distance and polar-angle constraints.
 */
export function computePlanetCameraTarget(
  layout: ChamberPlanetLayout,
): PlanetCameraTarget {
  const [lx, , lz] = layout.localPosition;
  const [wx, wy, wz] = layout.worldPosition;
  const radialDistance = Math.hypot(lx, lz);

  let offsetX = DEFAULT_FOCUS_OFFSET_X;
  let offsetZ = DEFAULT_FOCUS_OFFSET_Z;

  if (radialDistance > 1e-6) {
    const inwardX = -lx / radialDistance;
    const inwardZ = -lz / radialDistance;
    const tangentX = -inwardZ;
    const tangentZ = inwardX;
    const cosAngle = Math.cos(PLANET_FOCUS_TANGENT_ANGLE);
    const sinAngle = Math.sin(PLANET_FOCUS_TANGENT_ANGLE);

    offsetX =
      (inwardX * cosAngle + tangentX * sinAngle) *
      PLANET_FOCUS_HORIZONTAL_DISTANCE;
    offsetZ =
      (inwardZ * cosAngle + tangentZ * sinAngle) *
      PLANET_FOCUS_HORIZONTAL_DISTANCE;
  }

  return {
    position: [wx + offsetX, wy + DEFAULT_FOCUS_OFFSET_Y, wz + offsetZ],
    lookAt: [wx, wy, wz],
    fov: PLANET_FOCUS_FOV,
  };
}

/**
 * Resolves the authoritative overview camera pose for the Navigation Chamber
 * when no planet is selected.
 */
export function resolveChamberOverviewPose(consoleOpen: boolean): CameraPose {
  return resolveNodeCameraPose("navigation-chamber", consoleOpen);
}
