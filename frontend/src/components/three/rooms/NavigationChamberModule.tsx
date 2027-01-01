import { Html } from "@react-three/drei";
import { useFrame } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import type { Group, Mesh } from "three";
import { usePreferences } from "../../../contexts/PreferencesContext";
import { useSound } from "../../../contexts/SoundContext";
import { useWorkspace } from "../../../contexts/WorkspaceContext";
import type { Mission, Project } from "../../../lib/api";
import { formatPlanetCode } from "../../../lib/format";
import {
  getRoom,
  spatialRuntime,
  useSpatialNavigation,
  useSpatialSelector,
} from "../../../spatial";
import { SpatialInteractable } from "../kit/SpatialInteractable";
import { getVesselMaterials } from "../materials/vesselMaterials";
import {
  CHAMBER_HOLO_CENTER_Y,
  computeChamberPlanetLayouts,
  computePlanetCameraTarget,
  resolveChamberOverviewPose,
  type ChamberPlanetLayout,
} from "./galaxyLayout";
import { NavigationChamberArchitecture } from "./NavigationChamberArchitecture";
import type { RoomComponentProps } from "./roomRegistry";

function HolographicEmitterTable() {
  const materials = getVesselMaterials();
  const beaconRingRef = useRef<Mesh>(null);
  const { effectiveReducedMotion } = usePreferences();

  useFrame((_, delta) => {
    if (effectiveReducedMotion || !beaconRingRef.current) return;
    beaconRingRef.current.rotation.z += Math.min(delta, 0.05) * 0.22;
  });

  return (
    <group name="navigation-holo-emitter">
      {/* Matte graphite pedestal base */}
      <mesh position={[0, 0.36, 0]} material={materials.graphiteHull}>
        <cylinderGeometry args={[1.35, 1.65, 0.72, 24]} />
      </mesh>
      {/* Brushed titanium upper bezel */}
      <mesh position={[0, 0.79, 0]} material={materials.brushedTitanium}>
        <cylinderGeometry args={[1.52, 1.42, 0.14, 24]} />
      </mesh>
      {/* Dark titanium recessed emitter well */}
      <mesh position={[0, 0.85, 0]} material={materials.darkTitanium}>
        <cylinderGeometry args={[1.18, 1.18, 0.06, 24]} />
      </mesh>
      {/* Restrained icy-blue emitter collar */}
      <mesh
        position={[0, 0.89, 0]}
        rotation={[-Math.PI / 2, 0, 0]}
        material={materials.icyBlueSignal}
      >
        <torusGeometry args={[1.04, 0.026, 10, 48]} />
      </mesh>
      {/* Reinforced glass projection shroud */}
      <mesh position={[0, 1.0, 0]} material={materials.reinforcedGlass}>
        <cylinderGeometry args={[1.12, 1.24, 0.22, 24, 1, true]} />
      </mesh>

      {/* Central WAYPOINT projection core */}
      <group position={[0, CHAMBER_HOLO_CENTER_Y, 0]}>
        <mesh material={materials.brushedTitanium}>
          <octahedronGeometry args={[0.18, 0]} />
        </mesh>
        <mesh
          ref={beaconRingRef}
          rotation={[-Math.PI / 2, 0, 0]}
          material={materials.icyBlueSignal}
        >
          <ringGeometry args={[0.34, 0.38, 48]} />
        </mesh>
      </group>
    </group>
  );
}

function ChamberPlanetNode({
  layout,
  linkedMissions,
  isSelected,
  interactive,
  reducedMotion,
  onSelect,
}: {
  readonly layout: ChamberPlanetLayout;
  readonly linkedMissions: readonly Mission[];
  readonly isSelected: boolean;
  readonly interactive: boolean;
  readonly reducedMotion: boolean;
  readonly onSelect: (project: Project) => void;
}) {
  const bodyRef = useRef<Mesh>(null);
  const satGroupRef = useRef<Group>(null);
  const materials = getVesselMaterials();

  const completedCount = linkedMissions.filter(
    (m) => m.status === "completed",
  ).length;
  const progressAngle =
    (Math.max(0, Math.min(100, layout.project.progress_pct)) / 100) *
    Math.PI *
    2;
  const satellites = linkedMissions.slice(0, 6);

  useFrame((_, delta) => {
    if (reducedMotion) return;
    const dt = Math.min(delta, 0.05);
    if (bodyRef.current) {
      bodyRef.current.rotation.y += dt * (isSelected ? 0.24 : 0.12);
    }
    if (satGroupRef.current) {
      satGroupRef.current.rotation.y += dt * 0.3;
    }
  });

  return (
    <group>
      {/* Orbital track ring centered on projection plane */}
      <mesh
        position={[0, CHAMBER_HOLO_CENTER_Y, 0]}
        rotation={[-Math.PI / 2, 0, 0]}
      >
        <ringGeometry
          args={[layout.orbitRadius - 0.008, layout.orbitRadius + 0.008, 72]}
        />
        <meshBasicMaterial
          color={isSelected ? "#a8e0f7" : "#8e99a8"}
          transparent
          opacity={isSelected ? 0.42 : 0.16}
        />
      </mesh>

      <SpatialInteractable
        id={`planet-${layout.project.slug}`}
        position={layout.localPosition}
        disabled={!interactive}
        onActivate={() => onSelect(layout.project)}
      >
        {({ hovered }) => (
          <group>
            {/* Planetary body */}
            <mesh ref={bodyRef} scale={hovered || isSelected ? 1.1 : 1}>
              <sphereGeometry args={[layout.radius, 24, 24]} />
              <meshStandardMaterial
                color={layout.bodyColor}
                emissive={layout.accentColor}
                emissiveIntensity={isSelected ? 0.38 : hovered ? 0.28 : 0.14}
                roughness={0.46}
                metalness={0.5}
              />
            </mesh>

            {/* Subtle atmospheric glass rim */}
            <mesh scale={1.16} material={materials.reinforcedGlass}>
              <sphereGeometry args={[layout.radius, 18, 18]} />
            </mesh>

            {/* Status base ring */}
            <mesh rotation={[-Math.PI / 2, 0, 0]}>
              <ringGeometry
                args={[layout.radius + 0.09, layout.radius + 0.115, 48]}
              />
              <meshBasicMaterial
                color={layout.accentColor}
                transparent
                opacity={0.32}
              />
            </mesh>

            {/* Progress completion arc */}
            {progressAngle > 0.02 && (
              <mesh rotation={[-Math.PI / 2, 0, -Math.PI / 2]}>
                <ringGeometry
                  args={[
                    layout.radius + 0.13,
                    layout.radius + 0.165,
                    48,
                    1,
                    0,
                    progressAngle,
                  ]}
                />
                <meshBasicMaterial
                  color="#a8e0f7"
                  transparent
                  opacity={0.88}
                />
              </mesh>
            )}

            {/* Orbiting mission satellite nodes */}
            <group ref={satGroupRef}>
              {satellites.map((mission, satIdx) => {
                const angle =
                  (satIdx / Math.max(satellites.length, 1)) * Math.PI * 2;
                const r = layout.radius + 0.26;
                return (
                  <mesh
                    key={mission.id}
                    position={[Math.cos(angle) * r, 0.06, Math.sin(angle) * r]}
                    material={
                      mission.status === "completed"
                        ? materials.icyBlueActive
                        : materials.brushedTitanium
                    }
                  >
                    <sphereGeometry args={[0.028, 8, 8]} />
                  </mesh>
                );
              })}
            </group>

            {/* Restrained diegetic telemetry tag */}
            <Html
              position={[0, layout.radius + 0.3, 0]}
              center
              style={{ pointerEvents: "none", userSelect: "none" }}
            >
              <div
                className={`whitespace-nowrap rounded-[2px] border px-1.5 py-0.5 font-mono text-[9px] tracking-[0.06em] backdrop-blur-sm ${
                  isSelected
                    ? "border-[#8cd0ee]/70 bg-[#141820]/90 text-[#eaf4fb]"
                    : "border-[#8e99a8]/30 bg-[#0d1016]/80 text-[#c8d4e0]"
                }`}
              >
                <span className="mr-1 text-[#8e99a8]">
                  {formatPlanetCode(layout.index)}
                </span>
                <span className="font-medium">{layout.project.name}</span>
                <span className="ml-1.5 text-[#8cd0ee]">
                  {completedCount}/{linkedMissions.length}
                </span>
              </div>
            </Html>
          </group>
        )}
      </SpatialInteractable>
    </group>
  );
}

/**
 * Room-scale Navigation Chamber module hosting the physical holographic
 * galaxy projection inside the persistent `SpacecraftCanvas`.
 *
 * - Owns zero `<Canvas>`, zero `CameraRig`, and zero `<OrbitControls>`.
 * - Updates `spatialRuntime.target*` exclusively when idle and active so
 *   `CameraDirector` handles all damping, snapping, and OrbitControls handoff.
 * - Never disposes shared vessel materials.
 */
export default function NavigationChamberModule({
  roomId,
  isActive,
  onSelectEdge,
  onSelectConsole,
}: RoomComponentProps) {
  const { projects, allMissions } = useWorkspace();
  const { effectiveReducedMotion } = usePreferences();
  const { play } = useSound();
  const { navigateToPlanet } = useSpatialNavigation();

  const activePlanetSlug = useSpatialSelector((s) => s.activePlanetSlug);
  const transitionStatus = useSpatialSelector((s) => s.transitionStatus);
  const consoleOpen = useSpatialSelector((s) => s.consoleOpen);

  const room = getRoom(roomId);
  const layouts = useMemo(
    () => computeChamberPlanetLayouts(projects, room.worldOrigin),
    [projects, room.worldOrigin],
  );

  const selectedLayout = useMemo(() => {
    if (!activePlanetSlug) return null;
    return (
      layouts.find(
        (layout) =>
          layout.project.slug === activePlanetSlug ||
          String(layout.project.id) === activePlanetSlug,
      ) ?? null
    );
  }, [layouts, activePlanetSlug]);

  // Synchronize planet focus or overview target into `spatialRuntime` ONLY
  // when this chamber is active and no room transition is in flight.
  useEffect(() => {
    if (!isActive || transitionStatus !== "idle") {
      return;
    }

    if (selectedLayout) {
      const target = computePlanetCameraTarget(selectedLayout);
      spatialRuntime.targetPosition[0] = target.position[0];
      spatialRuntime.targetPosition[1] = target.position[1];
      spatialRuntime.targetPosition[2] = target.position[2];
      spatialRuntime.targetLookAt[0] = target.lookAt[0];
      spatialRuntime.targetLookAt[1] = target.lookAt[1];
      spatialRuntime.targetLookAt[2] = target.lookAt[2];
      spatialRuntime.targetFov = target.fov;
      return;
    }

    const overview = resolveChamberOverviewPose(consoleOpen);
    spatialRuntime.targetPosition[0] = overview.position[0];
    spatialRuntime.targetPosition[1] = overview.position[1];
    spatialRuntime.targetPosition[2] = overview.position[2];
    spatialRuntime.targetLookAt[0] = overview.lookAt[0];
    spatialRuntime.targetLookAt[1] = overview.lookAt[1];
    spatialRuntime.targetLookAt[2] = overview.lookAt[2];
    spatialRuntime.targetFov = overview.fov;
  }, [isActive, transitionStatus, selectedLayout, consoleOpen]);

  const handleSelectPlanet = (project: Project) => {
    if (!isActive) return;
    play("click");
    navigateToPlanet(project.slug, { mode: "cinematic" });
  };

  return (
    <NavigationChamberArchitecture
      roomId={roomId}
      onSelectEdge={isActive ? onSelectEdge : undefined}
      onSelectConsole={isActive ? onSelectConsole : undefined}
    >
      <HolographicEmitterTable />

      {layouts.map((layout) => (
        <ChamberPlanetNode
          key={layout.project.id}
          layout={layout}
          linkedMissions={allMissions.filter(
            (m) => m.project_id === layout.project.id,
          )}
          isSelected={selectedLayout?.project.id === layout.project.id}
          interactive={isActive}
          reducedMotion={effectiveReducedMotion}
          onSelect={handleSelectPlanet}
        />
      ))}
    </NavigationChamberArchitecture>
  );
}
