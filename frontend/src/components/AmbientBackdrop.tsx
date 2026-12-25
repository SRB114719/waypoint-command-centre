import { lazy, Suspense, useMemo, useState } from "react";
import { useLocation } from "react-router-dom";
import { usePreferences } from "../contexts/PreferencesContext";
import { canUse3D, isWebGLAvailable } from "../lib/webgl";
import { WebGLErrorBoundary } from "./WebGLErrorBoundary";

const LazyOrbitalStationScene = lazy(
  () => import("./three/OrbitalStationScene"),
);

const STAR_POINTS: ReadonlyArray<{ x: number; y: number; r: number; o: number }> = [
  { x: 6, y: 12, r: 0.9, o: 0.45 },
  { x: 14, y: 68, r: 0.7, o: 0.3 },
  { x: 22, y: 31, r: 1.0, o: 0.4 },
  { x: 29, y: 84, r: 0.8, o: 0.28 },
  { x: 37, y: 18, r: 0.6, o: 0.35 },
  { x: 45, y: 52, r: 0.8, o: 0.22 },
  { x: 52, y: 9, r: 1.1, o: 0.42 },
  { x: 59, y: 74, r: 0.7, o: 0.32 },
  { x: 66, y: 26, r: 0.8, o: 0.38 },
  { x: 74, y: 89, r: 0.9, o: 0.26 },
  { x: 81, y: 14, r: 0.7, o: 0.4 },
  { x: 88, y: 47, r: 1.0, o: 0.3 },
  { x: 93, y: 72, r: 0.8, o: 0.36 },
  { x: 97, y: 29, r: 0.6, o: 0.28 },
  { x: 11, y: 44, r: 0.6, o: 0.25 },
  { x: 33, y: 60, r: 0.7, o: 0.2 },
  { x: 71, y: 55, r: 0.6, o: 0.24 },
  { x: 85, y: 81, r: 0.7, o: 0.3 },
];

export function AmbientBackdrop() {
  const location = useLocation();
  const { preferences, effectiveReducedMotion } = usePreferences();
  const [contextLost, setContextLost] = useState(false);

  const webglSupported = useMemo(() => isWebGLAvailable(), []);
  // Keep only one active WebGL context: Galaxy Map renders its own 3D scene on /galaxy.
  const show3DBackdrop =
    location.pathname !== "/galaxy" &&
    !contextLost &&
    canUse3D(preferences.renderMode, effectiveReducedMotion, webglSupported);

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-0 overflow-hidden bg-space"
    >
      <div className="space-grid-bg absolute inset-0" />
      <svg
        viewBox="0 0 100 100"
        preserveAspectRatio="xMidYMid slice"
        className="absolute inset-0 h-full w-full"
      >
        <g fill="none" stroke="rgba(137, 146, 181, 0.08)" strokeWidth="0.12">
          <circle cx="84" cy="18" r="24" />
          <circle cx="84" cy="18" r="38" strokeDasharray="0.8 1.6" />
          <circle cx="12" cy="88" r="28" strokeDasharray="0.6 1.8" />
        </g>
        {STAR_POINTS.map((star, idx) => (
          <circle
            key={idx}
            cx={star.x}
            cy={star.y}
            r={star.r * 0.16}
            fill={idx % 5 === 0 ? "#65DDF5" : "#E6E9FF"}
            opacity={star.o}
          />
        ))}
      </svg>

      {show3DBackdrop && (
        <div className="absolute inset-0 opacity-65">
          <WebGLErrorBoundary
            fallback={null}
            onError={() => setContextLost(true)}
          >
            <Suspense fallback={null}>
              <LazyOrbitalStationScene onContextLost={() => setContextLost(true)} />
            </Suspense>
          </WebGLErrorBoundary>
        </div>
      )}
    </div>
  );
}
