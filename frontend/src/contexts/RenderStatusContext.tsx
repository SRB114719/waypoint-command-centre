import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { canUse3D, isWebGLAvailable } from "../lib/webgl";
import { usePreferences } from "./PreferencesContext";

export type RenderFallbackReason =
  | "WebGL Render Error"
  | "WebGL Context Lost"
  | "No WebGL"
  | "Reduced Motion"
  | "Manual 2D"
  | null;

export interface RenderStatusContextValue {
  /** Whether the browser supports WebGL (cached probe via `isWebGLAvailable`). */
  readonly webglSupported: boolean;
  /** Whether 3D rendering is permitted by preferences, reduced motion, and WebGL support. */
  readonly is3DEnabled: boolean;
  /** Whether the WebGL context is currently lost and awaiting `webglcontextrestored`. */
  readonly contextLost: boolean;
  /** Whether a React rendering error occurred inside the WebGL tree. */
  readonly renderError: boolean;
  /**
   * Whether the root `<Canvas>` should remain mounted.
   * Stays `true` during `contextLost` so the canvas can receive `webglcontextrestored`.
   */
  readonly shouldMount3DCanvas: boolean;
  /**
   * Whether 3D rendering is actively healthy and visible (`shouldMount3DCanvas && !contextLost`).
   * Becomes `false` while context is lost so 2D fallback UI/status can be presented.
   */
  readonly is3DActive: boolean;
  /** Human-readable reason when 2D fallback is active, or `null` when 3D is active. */
  readonly fallbackReason: RenderFallbackReason;
  /** Monotonically incremented key for remounting `WebGLErrorBoundary` on explicit retry. */
  readonly retryKey: number;
  /** Report a browser `webglcontextlost` event (keeps Canvas mounted for restoration). */
  readonly reportContextLost: () => void;
  /** Report a browser `webglcontextrestored` event (resumes active 3D status). */
  readonly reportContextRestored: () => void;
  /** Report a React rendering error caught by `WebGLErrorBoundary`. */
  readonly reportRenderError: () => void;
  /** Explicitly clear error/loss flags and bump `retryKey` to remount the 3D tree. */
  readonly retry3D: () => void;
}

const RenderStatusContext = createContext<RenderStatusContextValue | null>(null);

export function RenderStatusProvider({ children }: { children: ReactNode }) {
  const { preferences, effectiveReducedMotion } = usePreferences();

  const webglSupported = useMemo(() => isWebGLAvailable(), []);
  const is3DEnabled = canUse3D(
    preferences.renderMode,
    effectiveReducedMotion,
    webglSupported,
  );

  const [contextLost, setContextLost] = useState(false);
  const [renderError, setRenderError] = useState(false);
  const [retryKey, setRetryKey] = useState(0);

  // Clear transient error/loss state if the user explicitly switches away from 3D
  // so re-enabling 3D later starts cleanly.
  useEffect(() => {
    if (!is3DEnabled) {
      setContextLost(false);
      setRenderError(false);
    }
  }, [is3DEnabled]);

  const reportContextLost = useCallback(() => {
    setContextLost(true);
  }, []);

  const reportContextRestored = useCallback(() => {
    setContextLost(false);
  }, []);

  const reportRenderError = useCallback(() => {
    setRenderError(true);
  }, []);

  const retry3D = useCallback(() => {
    setRenderError(false);
    setContextLost(false);
    setRetryKey((prev) => prev + 1);
  }, []);

  const shouldMount3DCanvas = is3DEnabled && !renderError;
  const is3DActive = shouldMount3DCanvas && !contextLost;

  const fallbackReason: RenderFallbackReason = renderError
    ? "WebGL Render Error"
    : contextLost
      ? "WebGL Context Lost"
      : !webglSupported
        ? "No WebGL"
        : effectiveReducedMotion
          ? "Reduced Motion"
          : preferences.renderMode === "2d"
            ? "Manual 2D"
            : null;

  const value = useMemo<RenderStatusContextValue>(
    () => ({
      webglSupported,
      is3DEnabled,
      contextLost,
      renderError,
      shouldMount3DCanvas,
      is3DActive,
      fallbackReason,
      retryKey,
      reportContextLost,
      reportContextRestored,
      reportRenderError,
      retry3D,
    }),
    [
      webglSupported,
      is3DEnabled,
      contextLost,
      renderError,
      shouldMount3DCanvas,
      is3DActive,
      fallbackReason,
      retryKey,
      reportContextLost,
      reportContextRestored,
      reportRenderError,
      retry3D,
    ],
  );

  return (
    <RenderStatusContext.Provider value={value}>
      {children}
    </RenderStatusContext.Provider>
  );
}

export function useRenderStatus(): RenderStatusContextValue {
  const ctx = useContext(RenderStatusContext);
  if (!ctx) {
    throw new Error("useRenderStatus must be used within RenderStatusProvider");
  }
  return ctx;
}
