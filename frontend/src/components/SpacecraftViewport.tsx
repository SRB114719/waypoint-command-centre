import { lazy, Suspense } from "react";
import { useLocation } from "react-router-dom";
import { useRenderStatus } from "../contexts/RenderStatusContext";
import { WebGLErrorBoundary } from "./WebGLErrorBoundary";

const LazySpacecraftCanvas = lazy(() => import("./three/SpacecraftCanvas"));

const STAR_POINTS: ReadonlyArray<{ x: number; y: number; r: number; o: number }> = [
  { x: 6, y: 12, r: 0.9, o: 0.42 },
  { x: 14, y: 68, r: 0.7, o: 0.28 },
  { x: 22, y: 31, r: 1.0, o: 0.36 },
  { x: 29, y: 84, r: 0.8, o: 0.24 },
  { x: 37, y: 18, r: 0.6, o: 0.32 },
  { x: 45, y: 52, r: 0.8, o: 0.2 },
  { x: 52, y: 9, r: 1.1, o: 0.38 },
  { x: 59, y: 74, r: 0.7, o: 0.28 },
  { x: 66, y: 26, r: 0.8, o: 0.34 },
  { x: 74, y: 89, r: 0.9, o: 0.24 },
  { x: 81, y: 14, r: 0.7, o: 0.36 },
  { x: 88, y: 47, r: 1.0, o: 0.28 },
  { x: 93, y: 72, r: 0.8, o: 0.32 },
  { x: 97, y: 29, r: 0.6, o: 0.25 },
  { x: 11, y: 44, r: 0.6, o: 0.22 },
  { x: 33, y: 60, r: 0.7, o: 0.18 },
  { x: 71, y: 55, r: 0.6, o: 0.22 },
  { x: 85, y: 81, r: 0.7, o: 0.26 },
];

/**
 * Three.js-free root viewport wrapper hosting the static 2D graphite/grid
 * fallback backdrop and the lazily loaded persistent `SpacecraftCanvas`.
 *
 * Lifecycle guarantees:
 * - Keeps `SpacecraftCanvas` mounted (hidden via opacity/visibility) during
 *   `webglcontextlost` so `CanvasLifecycleGuard` can receive `webglcontextrestored`.
 * - Temporarily defers on `/galaxy` during Milestone 2B.3b so the legacy
 *   Galaxy Map Canvas and spatial Canvas never coexist simultaneously.
 * - Remains `pointer-events-none` across the viewport so 2D UI is unobstructed.
 */
export function SpacecraftViewport() {
  const location = useLocation();
  const {
    shouldMount3DCanvas,
    is3DActive,
    contextLost,
    renderError,
    retryKey,
    reportRenderError,
    retry3D,
  } = useRenderStatus();

  // Temporary Milestone 2B.3b guard until Milestone 2B.4 unifies /galaxy
  // into NavigationChamberScene inside this single Canvas.
  const deferToLegacyGalaxyMap =
    location.pathname === "/galaxy" || location.pathname.startsWith("/galaxy/");

  const mountCanvas = shouldMount3DCanvas && !deferToLegacyGalaxyMap;

  return (
    <>
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-0 overflow-hidden bg-[#0d1016]"
      >
        <div className="space-grid-bg absolute inset-0" />
        <svg
          viewBox="0 0 100 100"
          preserveAspectRatio="xMidYMid slice"
          className="absolute inset-0 h-full w-full"
        >
          <g fill="none" stroke="rgba(164, 178, 196, 0.08)" strokeWidth="0.12">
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
              fill={idx % 5 === 0 ? "#8cd0ee" : "#e8f0f8"}
              opacity={star.o}
            />
          ))}
        </svg>

        {mountCanvas && (
          <div
            className={`absolute inset-0 transition-opacity duration-200 ${
              is3DActive ? "opacity-75" : "invisible opacity-0"
            }`}
          >
            <WebGLErrorBoundary
              key={retryKey}
              fallback={null}
              onError={() => reportRenderError()}
            >
              <Suspense fallback={null}>
                <LazySpacecraftCanvas orbitInteractive={false} />
              </Suspense>
            </WebGLErrorBoundary>
          </div>
        )}
      </div>

      {!deferToLegacyGalaxyMap && renderError && (
        <div
          role="status"
          className="pointer-events-auto fixed bottom-16 left-4 z-40 flex items-center gap-2.5 rounded-[3px] border border-hairline bg-[#141820]/95 px-3 py-2 font-mono-tabular text-[10px] uppercase tracking-[0.12em] text-primary backdrop-blur-md md:bottom-4"
        >
          <span className="text-muted">3D Fallback Active · Render Error</span>
          <button
            type="button"
            onClick={retry3D}
            className="cmd-btn cmd-btn-ghost py-1 text-[10px]"
          >
            Retry 3D
          </button>
        </div>
      )}

      {!deferToLegacyGalaxyMap && !renderError && contextLost && (
        <div
          role="status"
          className="pointer-events-none fixed bottom-16 left-4 z-40 rounded-[3px] border border-hairline bg-[#141820]/90 px-3 py-2 font-mono-tabular text-[10px] uppercase tracking-[0.12em] text-muted backdrop-blur-md md:bottom-4"
        >
          WebGL Context Lost · 2D Fallback Active
        </div>
      )}
    </>
  );
}
