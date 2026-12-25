import { Html, OrbitControls, Stars } from "@react-three/drei";
import { Canvas, useFrame, useThree, type ThreeEvent } from "@react-three/fiber";
import { useEffect, useMemo, useRef, useState } from "react";
import { Vector3, type Group, type Mesh } from "three";
import type { OrbitControls as OrbitControlsImpl } from "three-stdlib";
import type { Mission, Project } from "../../lib/api";
import { formatPlanetCode } from "../../lib/format";

interface GalaxyMap3DSceneProps {
  projects: Project[];
  missions: Mission[];
  selectedProjectId: number | null;
  onSelectProject: (project: Project | null) => void;
  onContextLost?: () => void;
}

interface PlanetLayout {
  project: Project;
  index: number;
  orbitRadius: number;
  position: [number, number, number];
  radius: number;
  color: string;
  emissive: string;
}

const PLANET_PALETTES: ReadonlyArray<{ color: string; emissive: string }> = [
  { color: "#2A3E6B", emissive: "#65DDF5" },
  { color: "#342764", emissive: "#9166F5" },
  { color: "#2C2E57", emissive: "#B28AFF" },
  { color: "#1D445E", emissive: "#65DDF5" },
];

function computeLayouts(projects: Project[]): PlanetLayout[] {
  return projects.map((project, index) => {
    const orbitRadius = 3.2 + index * 2.15;
    const angle = index * 2.15 + 0.55;
    const y = index % 2 === 0 ? 0.18 : -0.22;
    const palette = PLANET_PALETTES[index % PLANET_PALETTES.length];
    return {
      project,
      index,
      orbitRadius,
      position: [
        Math.cos(angle) * orbitRadius,
        y,
        Math.sin(angle) * orbitRadius,
      ],
      radius: 0.62 + (index === 0 ? 0.12 : 0),
      color: palette.color,
      emissive: palette.emissive,
    };
  });
}

function statusColor(status: string): string {
  switch (status) {
    case "completed":
      return "#65DDF5";
    case "paused":
      return "#B28AFF";
    case "archived":
      return "#8992B5";
    default:
      return "#9166F5";
  }
}

const OVERVIEW_POS = new Vector3(0, 8.2, 13.5);
const OVERVIEW_TARGET = new Vector3(0, 0, 0);

function CameraRig({
  selectedLayout,
}: {
  selectedLayout: PlanetLayout | null;
}) {
  const { camera } = useThree();
  const controlsRef = useRef<OrbitControlsImpl | null>(null);
  const transitioningRef = useRef(false);
  const goalPosRef = useRef(OVERVIEW_POS.clone());
  const goalTargetRef = useRef(OVERVIEW_TARGET.clone());

  useEffect(() => {
    if (selectedLayout) {
      const [px, py, pz] = selectedLayout.position;
      goalTargetRef.current.set(px, py, pz);
      goalPosRef.current.set(px + 2.6, py + 2.1, pz + 4.4);
    } else {
      goalTargetRef.current.copy(OVERVIEW_TARGET);
      goalPosRef.current.copy(OVERVIEW_POS);
    }
    transitioningRef.current = true;
  }, [selectedLayout]);

  useFrame((_, delta) => {
    const controls = controlsRef.current;
    if (!controls || !transitioningRef.current) return;

    const alpha = 1 - Math.exp(-Math.min(delta, 0.05) * 4.5);
    camera.position.lerp(goalPosRef.current, alpha);
    controls.target.lerp(goalTargetRef.current, alpha);
    controls.update();

    if (
      camera.position.distanceTo(goalPosRef.current) < 0.04 &&
      controls.target.distanceTo(goalTargetRef.current) < 0.04
    ) {
      transitioningRef.current = false;
    }
  });

  return (
    <OrbitControls
      ref={controlsRef}
      enableDamping
      dampingFactor={0.07}
      minDistance={2.8}
      maxDistance={26}
      maxPolarAngle={Math.PI * 0.48}
      onStart={() => {
        transitioningRef.current = false;
      }}
    />
  );
}

function PlanetNode({
  layout,
  linkedMissions,
  isSelected,
  onSelect,
}: {
  layout: PlanetLayout;
  linkedMissions: Mission[];
  isSelected: boolean;
  onSelect: (project: Project) => void;
}) {
  const [hovered, setHovered] = useState(false);
  const bodyRef = useRef<Mesh>(null);
  const satGroupRef = useRef<Group>(null);

  const completedCount = linkedMissions.filter((m) => m.status === "completed").length;
  const progressAngle =
    (Math.max(0, Math.min(100, layout.project.progress_pct)) / 100) * Math.PI * 2;
  const ringAccent = statusColor(layout.project.status);
  const satellites = linkedMissions.slice(0, 6);

  useEffect(() => {
    if (!hovered) return;
    document.body.style.cursor = "pointer";
    return () => {
      document.body.style.cursor = "";
    };
  }, [hovered]);

  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.05);
    if (bodyRef.current) {
      bodyRef.current.rotation.y += dt * (isSelected ? 0.28 : 0.14);
    }
    if (satGroupRef.current) {
      satGroupRef.current.rotation.y += dt * 0.35;
    }
  });

  const handleClick = (event: ThreeEvent<MouseEvent>) => {
    event.stopPropagation();
    onSelect(layout.project);
  };

  return (
    <group>
      <mesh rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[layout.orbitRadius - 0.018, layout.orbitRadius + 0.018, 96]} />
        <meshBasicMaterial
          color={isSelected ? "#65DDF5" : "#8992B5"}
          transparent
          opacity={isSelected ? 0.38 : 0.14}
        />
      </mesh>

      <group position={layout.position}>
        <mesh
          ref={bodyRef}
          onClick={handleClick}
          onPointerOver={(event) => {
            event.stopPropagation();
            setHovered(true);
          }}
          onPointerOut={() => setHovered(false)}
          scale={hovered || isSelected ? 1.09 : 1}
        >
          <sphereGeometry args={[layout.radius, 32, 32]} />
          <meshStandardMaterial
            color={layout.color}
            emissive={isSelected ? "#B28AFF" : layout.emissive}
            emissiveIntensity={isSelected ? 0.5 : hovered ? 0.38 : 0.18}
            roughness={0.48}
            metalness={0.35}
          />
        </mesh>

        <mesh scale={1.18}>
          <sphereGeometry args={[layout.radius, 24, 24]} />
          <meshBasicMaterial
            color={isSelected ? "#65DDF5" : layout.emissive}
            transparent
            opacity={isSelected ? 0.16 : hovered ? 0.11 : 0.06}
            depthWrite={false}
          />
        </mesh>

        <mesh rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[layout.radius + 0.2, layout.radius + 0.245, 64]} />
          <meshBasicMaterial
            color={ringAccent}
            transparent
            opacity={0.3}
          />
        </mesh>

        {progressAngle > 0.02 && (
          <mesh rotation={[-Math.PI / 2, 0, -Math.PI / 2]}>
            <ringGeometry
              args={[
                layout.radius + 0.27,
                layout.radius + 0.33,
                48,
                1,
                0,
                progressAngle,
              ]}
            />
            <meshBasicMaterial color="#65DDF5" transparent opacity={0.92} />
          </mesh>
        )}

        <group ref={satGroupRef}>
          {satellites.map((mission, satIdx) => {
            const angle = (satIdx / Math.max(satellites.length, 1)) * Math.PI * 2;
            const r = layout.radius + 0.5;
            return (
              <mesh
                key={mission.id}
                position={[Math.cos(angle) * r, 0.12, Math.sin(angle) * r]}
              >
                <sphereGeometry args={[0.055, 8, 8]} />
                <meshBasicMaterial
                  color={mission.status === "completed" ? "#65DDF5" : "#B28AFF"}
                />
              </mesh>
            );
          })}
        </group>

        <Html
          position={[0, layout.radius + 0.62, 0]}
          center
          style={{ pointerEvents: "none", userSelect: "none" }}
        >
          <div
            className={`whitespace-nowrap rounded-[3px] border px-2 py-0.5 font-mono text-[10px] backdrop-blur-sm ${
              isSelected
                ? "border-cyan/70 bg-navy/90 text-cyan"
                : "border-[rgba(137,146,181,0.3)] bg-space/80 text-primary"
            }`}
          >
            <span className="mr-1.5 text-muted">{formatPlanetCode(layout.index)}</span>
            <span className="font-semibold">{layout.project.name}</span>
            <span className="ml-1.5 text-lavender">
              {completedCount}/{linkedMissions.length}
            </span>
            <span className="ml-1 text-muted">· {layout.project.progress_pct}%</span>
          </div>
        </Html>
      </group>
    </group>
  );
}

function CentralBeacon() {
  const ringRef = useRef<Mesh>(null);
  useFrame((_, delta) => {
    if (ringRef.current) {
      ringRef.current.rotation.z += Math.min(delta, 0.05) * 0.25;
    }
  });

  return (
    <group>
      <mesh>
        <octahedronGeometry args={[0.52, 1]} />
        <meshStandardMaterial
          color="#191D38"
          emissive="#65DDF5"
          emissiveIntensity={0.85}
          roughness={0.25}
          metalness={0.7}
        />
      </mesh>
      <mesh ref={ringRef} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[0.92, 1.0, 48]} />
        <meshBasicMaterial color="#65DDF5" transparent opacity={0.45} />
      </mesh>
      <Html
        position={[0, -0.95, 0]}
        center
        style={{ pointerEvents: "none", userSelect: "none" }}
      >
        <div className="font-mono text-[9px] uppercase tracking-[0.18em] text-muted">
          WAYPOINT
        </div>
      </Html>
    </group>
  );
}

export default function GalaxyMap3DScene({
  projects,
  missions,
  selectedProjectId,
  onSelectProject,
  onContextLost,
}: GalaxyMap3DSceneProps) {
  const layouts = useMemo(() => computeLayouts(projects), [projects]);
  const selectedLayout =
    layouts.find((layout) => layout.project.id === selectedProjectId) ?? null;

  return (
    <Canvas
      dpr={[1, 1.5]}
      camera={{ position: [0, 8.2, 13.5], fov: 42, near: 0.1, far: 140 }}
      gl={{ antialias: true, alpha: true, powerPreference: "default" }}
      onPointerMissed={() => onSelectProject(null)}
      onCreated={({ gl }) => {
        const canvas = gl.domElement;
        const handleLost = (event: Event) => {
          event.preventDefault();
          onContextLost?.();
        };
        canvas.addEventListener("webglcontextlost", handleLost, false);
      }}
      className="h-full w-full"
    >
      <color attach="background" args={["#080B18"]} />
      <ambientLight intensity={0.45} color="#8992B5" />
      <pointLight position={[0, 1.5, 0]} intensity={3.2} distance={30} color="#65DDF5" />
      <directionalLight position={[10, 12, 8]} intensity={1.1} color="#E6E9FF" />
      <directionalLight position={[-10, -4, -8]} intensity={0.75} color="#9166F5" />
      <Stars radius={55} depth={35} count={1400} factor={2.6} saturation={0.2} fade speed={0.2} />

      <CentralBeacon />

      {layouts.map((layout) => (
        <PlanetNode
          key={layout.project.id}
          layout={layout}
          linkedMissions={missions.filter((m) => m.project_id === layout.project.id)}
          isSelected={layout.project.id === selectedProjectId}
          onSelect={(project) => onSelectProject(project)}
        />
      ))}

      <CameraRig selectedLayout={selectedLayout} />
    </Canvas>
  );
}
