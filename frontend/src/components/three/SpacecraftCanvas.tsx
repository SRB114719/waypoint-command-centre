import { Environment, Lightformer, Stars } from "@react-three/drei";
import { Canvas, useThree } from "@react-three/fiber";
import { useEffect } from "react";
import { useRenderStatus } from "../../contexts/RenderStatusContext";
import { CameraDirector } from "./CameraDirector";
import { RoomManager } from "./rooms/RoomManager";

/**
 * Attaches symmetrical `webglcontextlost` and `webglcontextrestored` listeners
 * to the active WebGL canvas element with StrictMode-safe cleanup.
 *
 * Calls `event.preventDefault()` on context loss so the browser can restore
 * the WebGL context while the Canvas remains mounted. Never disposes shared
 * vessel materials during context loss or ordinary component cleanup.
 */
function CanvasLifecycleGuard() {
  const gl = useThree((state) => state.gl);
  const { reportContextLost, reportContextRestored } = useRenderStatus();

  useEffect(() => {
    const canvas = gl.domElement;

    const handleContextLost = (event: Event) => {
      event.preventDefault();
      reportContextLost();
    };

    const handleContextRestored = () => {
      reportContextRestored();
    };

    canvas.addEventListener("webglcontextlost", handleContextLost, false);
    canvas.addEventListener(
      "webglcontextrestored",
      handleContextRestored,
      false,
    );

    return () => {
      canvas.removeEventListener("webglcontextlost", handleContextLost, false);
      canvas.removeEventListener(
        "webglcontextrestored",
        handleContextRestored,
        false,
      );
    };
  }, [gl, reportContextLost, reportContextRestored]);

  return null;
}

export interface SpacecraftCanvasProps {
  /** Reserved for Milestone 2B.4+ interactive orbit handoff (defaults to false in 2B.3). */
  readonly orbitInteractive?: boolean;
}

/**
 * Root-level persistent spatial React Three Fiber Canvas hosting the
 * characterless `CameraDirector`, modular `RoomManager`, restrained starfield,
 * and StrictMode-safe WebGL lifecycle guard.
 *
 * Intended to be loaded lazily via `React.lazy()` at the viewport wrapper
 * boundary so 2D / reduced-motion users never eagerly download Three.js chunks.
 */
export default function SpacecraftCanvas({
  orbitInteractive = false,
}: SpacecraftCanvasProps) {
  return (
    <Canvas
      dpr={[1, 1.5]}
      camera={{ position: [0, 21.9, 5.2], fov: 38, near: 0.1, far: 240 }}
      gl={{
        antialias: true,
        alpha: true,
        powerPreference: "default",
      }}
      className="h-full w-full"
    >
      <color attach="background" args={["#0d1016"]} />
      <Environment resolution={64} frames={1} environmentIntensity={0.85}>
        {/* Overhead cool-white architectural light strip reflection */}
        <Lightformer
          form="rect"
          intensity={1.35}
          color="#e8f0f7"
          position={[0, 6, 0]}
          rotation={[Math.PI / 2, 0, 0]}
          scale={[12, 3.5, 1]}
        />
        {/* Forward cool-neutral viewport reflection */}
        <Lightformer
          form="rect"
          intensity={1.1}
          color="#d2e2f0"
          position={[0, 2.2, -8]}
          rotation={[0, 0, 0]}
          scale={[10, 4, 1]}
        />
        {/* Port and starboard cool-slate bulkhead bounce */}
        <Lightformer
          form="rect"
          intensity={0.55}
          color="#9aaab8"
          position={[-8, 2.5, 0]}
          rotation={[0, Math.PI / 2, 0]}
          scale={[10, 3.5, 1]}
        />
        <Lightformer
          form="rect"
          intensity={0.55}
          color="#9aaab8"
          position={[8, 2.5, 0]}
          rotation={[0, -Math.PI / 2, 0]}
          scale={[10, 3.5, 1]}
        />
        {/* Subtle dark-slate deck bounce */}
        <Lightformer
          form="rect"
          intensity={0.22}
          color="#3a4554"
          position={[0, -4, 0]}
          rotation={[-Math.PI / 2, 0, 0]}
          scale={[14, 14, 1]}
        />
      </Environment>
      <Stars
        radius={70}
        depth={35}
        count={800}
        factor={2.1}
        saturation={0.05}
        fade
        speed={0.12}
      />
      <CanvasLifecycleGuard />
      <CameraDirector enabled orbitInteractive={orbitInteractive} />
      <RoomManager />
    </Canvas>
  );
}
