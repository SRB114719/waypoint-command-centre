import { Stars } from "@react-three/drei";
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
