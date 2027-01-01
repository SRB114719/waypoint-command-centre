import type { LightingPresetId, Vec3Tuple } from "../../../spatial";

export interface DirectionalLightSpec {
  readonly position: Vec3Tuple;
  readonly color: string;
  readonly intensity: number;
}

export interface PointLightSpec {
  readonly position: Vec3Tuple;
  readonly color: string;
  readonly intensity: number;
  readonly distance: number;
}

export interface LightingPresetConfig {
  readonly ambientColor: string;
  readonly ambientIntensity: number;
  readonly hemisphereSkyColor: string;
  readonly hemisphereGroundColor: string;
  readonly hemisphereIntensity: number;
  readonly keyLight: DirectionalLightSpec;
  readonly rimLight: DirectionalLightSpec;
  readonly accentLight: PointLightSpec | null;
}

export const LIGHTING_PRESETS: Readonly<
  Record<LightingPresetId, LightingPresetConfig>
> = Object.freeze({
  "bridge-starlight": {
    ambientColor: "#9eb0c4",
    ambientIntensity: 0.28,
    hemisphereSkyColor: "#d9e8f5",
    hemisphereGroundColor: "#1a1f27",
    hemisphereIntensity: 0.34,
    keyLight: { position: [6, 9, 7], color: "#eef4fb", intensity: 1.15 },
    rimLight: { position: [-8, 4, -9], color: "#9fd2ec", intensity: 0.65 },
    accentLight: null,
  },
  "command-focused": {
    ambientColor: "#8f9eae",
    ambientIntensity: 0.22,
    hemisphereSkyColor: "#cedbe8",
    hemisphereGroundColor: "#171b22",
    hemisphereIntensity: 0.26,
    keyLight: { position: [3, 7, 5], color: "#f2f6fb", intensity: 1.05 },
    rimLight: { position: [-6, 3, -5], color: "#90c4e0", intensity: 0.5 },
    accentLight: {
      position: [0, 3.2, 0.5],
      color: "#d9ecfa",
      intensity: 0.7,
      distance: 12,
    },
  },
  "lounge-panoramic": {
    ambientColor: "#94a6ba",
    ambientIntensity: 0.24,
    hemisphereSkyColor: "#cfe2f2",
    hemisphereGroundColor: "#151a22",
    hemisphereIntensity: 0.32,
    keyLight: { position: [8, 7, 4], color: "#e5eff9", intensity: 0.9 },
    rimLight: { position: [-7, 5, -8], color: "#9fd0ea", intensity: 0.7 },
    accentLight: null,
  },
  "navigation-holo": {
    ambientColor: "#a8b4c2",
    ambientIntensity: 0.48,
    hemisphereSkyColor: "#e2ebf4",
    hemisphereGroundColor: "#232a35",
    hemisphereIntensity: 0.58,
    keyLight: { position: [8, 12, 6], color: "#f2f6fb", intensity: 2.1 },
    rimLight: { position: [-6, 7, -10], color: "#bfd6e8", intensity: 1.35 },
    accentLight: {
      position: [0, 1.9, 0],
      color: "#a4d4ec",
      intensity: 7.5,
      distance: 11,
    },
  },
  "observatory-deep": {
    ambientColor: "#7e90a6",
    ambientIntensity: 0.2,
    hemisphereSkyColor: "#bfd6eb",
    hemisphereGroundColor: "#11151c",
    hemisphereIntensity: 0.24,
    keyLight: { position: [7, 8, 5], color: "#dce9f7", intensity: 0.85 },
    rimLight: { position: [-8, 5, -9], color: "#8ec4e6", intensity: 0.6 },
    accentLight: null,
  },
  "operations-task": {
    ambientColor: "#9ba8b8",
    ambientIntensity: 0.32,
    hemisphereSkyColor: "#e6eef6",
    hemisphereGroundColor: "#1b2028",
    hemisphereIntensity: 0.36,
    keyLight: { position: [4, 10, 6], color: "#f6f9fc", intensity: 1.25 },
    rimLight: { position: [-6, 5, -6], color: "#a6cfe6", intensity: 0.5 },
    accentLight: null,
  },
  "lab-clean": {
    ambientColor: "#a8b4c2",
    ambientIntensity: 0.36,
    hemisphereSkyColor: "#f0f5fa",
    hemisphereGroundColor: "#1e232b",
    hemisphereIntensity: 0.4,
    keyLight: { position: [3, 10, 5], color: "#ffffff", intensity: 1.3 },
    rimLight: { position: [-5, 6, -5], color: "#c2dff0", intensity: 0.5 },
    accentLight: null,
  },
  "engineering-industrial": {
    ambientColor: "#8b97a6",
    ambientIntensity: 0.24,
    hemisphereSkyColor: "#c8d6e4",
    hemisphereGroundColor: "#161a20",
    hemisphereIntensity: 0.28,
    keyLight: { position: [6, 9, 6], color: "#e8eff7", intensity: 1.1 },
    rimLight: { position: [-7, 3, -7], color: "#7ec2e4", intensity: 0.65 },
    accentLight: {
      position: [0, 3.0, -2.0],
      color: "#86cce8",
      intensity: 1.0,
      distance: 15,
    },
  },
  "comms-array": {
    ambientColor: "#8d9cae",
    ambientIntensity: 0.25,
    hemisphereSkyColor: "#d0e0ee",
    hemisphereGroundColor: "#161b22",
    hemisphereIntensity: 0.3,
    keyLight: { position: [5, 8, 6], color: "#eef4fa", intensity: 1.05 },
    rimLight: { position: [-7, 4, -6], color: "#8bc9e8", intensity: 0.6 },
    accentLight: null,
  },
  "archive-quiet": {
    ambientColor: "#8a96a4",
    ambientIntensity: 0.24,
    hemisphereSkyColor: "#d4dfe9",
    hemisphereGroundColor: "#151920",
    hemisphereIntensity: 0.28,
    keyLight: { position: [4, 8, 6], color: "#edf2f8", intensity: 0.95 },
    rimLight: { position: [-6, 4, -6], color: "#9cc2dc", intensity: 0.45 },
    accentLight: null,
  },
  "gallery-spot": {
    ambientColor: "#85919f",
    ambientIntensity: 0.22,
    hemisphereSkyColor: "#d6e2ed",
    hemisphereGroundColor: "#14181e",
    hemisphereIntensity: 0.26,
    keyLight: { position: [3, 9, 5], color: "#f5f8fc", intensity: 1.1 },
    rimLight: { position: [-6, 4, -6], color: "#a5cce4", intensity: 0.5 },
    accentLight: {
      position: [0, 4.2, -1.5],
      color: "#eef5fc",
      intensity: 0.85,
      distance: 14,
    },
  },
  "config-minimal": {
    ambientColor: "#94a0ad",
    ambientIntensity: 0.28,
    hemisphereSkyColor: "#e2eaf2",
    hemisphereGroundColor: "#181d24",
    hemisphereIntensity: 0.32,
    keyLight: { position: [4, 8, 5], color: "#f3f7fb", intensity: 1.05 },
    rimLight: { position: [-5, 4, -5], color: "#acc9dd", intensity: 0.45 },
    accentLight: null,
  },
  "atrium-open": {
    ambientColor: "#9cb0c4",
    ambientIntensity: 0.3,
    hemisphereSkyColor: "#dceaf6",
    hemisphereGroundColor: "#171c24",
    hemisphereIntensity: 0.38,
    keyLight: { position: [10, 14, 8], color: "#f2f7fc", intensity: 1.2 },
    rimLight: { position: [-10, 6, -10], color: "#98cde8", intensity: 0.7 },
    accentLight: null,
  },
  "hangar-bay": {
    ambientColor: "#8e9aa8",
    ambientIntensity: 0.26,
    hemisphereSkyColor: "#d4e0ec",
    hemisphereGroundColor: "#15191f",
    hemisphereIntensity: 0.3,
    keyLight: { position: [9, 13, 9], color: "#f0f5fa", intensity: 1.25 },
    rimLight: { position: [-9, 5, -9], color: "#94c4de", intensity: 0.6 },
    accentLight: null,
  },
  "exterior-orbital": {
    ambientColor: "#7e90a4",
    ambientIntensity: 0.2,
    hemisphereSkyColor: "#cfe2f4",
    hemisphereGroundColor: "#0e1218",
    hemisphereIntensity: 0.22,
    keyLight: { position: [18, 14, 12], color: "#f7faff", intensity: 1.45 },
    rimLight: { position: [-16, -6, -14], color: "#8ec6e6", intensity: 0.65 },
    accentLight: null,
  },
});

export function getLightingPreset(
  presetId: LightingPresetId,
): LightingPresetConfig {
  return LIGHTING_PRESETS[presetId];
}

export interface VesselLightingRigProps {
  readonly preset: LightingPresetId;
  readonly origin?: Vec3Tuple;
}

/**
 * Performance-conscious lighting rig for the active room.
 *
 * Directional lights are rendered at world-space relative direction vectors
 * pointing at Three.js's default `(0, 0, 0)` target so parallel illumination
 * angles remain identical regardless of the active room's `worldOrigin`
 * elevation or offset. Only the bounded local `pointLight` is translated
 * to `origin` so its falloff stays room-relative.
 */
export function VesselLightingRig({
  preset,
  origin = [0, 0, 0],
}: VesselLightingRigProps) {
  const config = getLightingPreset(preset);
  const [ox, oy, oz] = origin;

  return (
    <>
      <ambientLight
        color={config.ambientColor}
        intensity={config.ambientIntensity}
      />
      <hemisphereLight
        args={[
          config.hemisphereSkyColor,
          config.hemisphereGroundColor,
          config.hemisphereIntensity,
        ]}
      />
      <directionalLight
        position={[
          config.keyLight.position[0],
          config.keyLight.position[1],
          config.keyLight.position[2],
        ]}
        color={config.keyLight.color}
        intensity={config.keyLight.intensity}
      />
      <directionalLight
        position={[
          config.rimLight.position[0],
          config.rimLight.position[1],
          config.rimLight.position[2],
        ]}
        color={config.rimLight.color}
        intensity={config.rimLight.intensity}
      />
      {config.accentLight && (
        <pointLight
          position={[
            ox + config.accentLight.position[0],
            oy + config.accentLight.position[1],
            oz + config.accentLight.position[2],
          ]}
          color={config.accentLight.color}
          intensity={config.accentLight.intensity}
          distance={config.accentLight.distance}
        />
      )}
    </>
  );
}
