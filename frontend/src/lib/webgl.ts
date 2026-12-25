import type { RenderMode } from "../contexts/PreferencesContext";

let cachedWebGLSupport: boolean | null = null;

export function isWebGLAvailable(): boolean {
  if (cachedWebGLSupport !== null) {
    return cachedWebGLSupport;
  }
  if (typeof document === "undefined") {
    return false;
  }
  try {
    const canvas = document.createElement("canvas");
    const gl = (canvas.getContext("webgl2") ||
      canvas.getContext("webgl")) as
      | WebGLRenderingContext
      | WebGL2RenderingContext
      | null;
    if (!gl) {
      cachedWebGLSupport = false;
      return false;
    }
    const loseExt = gl.getExtension("WEBGL_lose_context");
    loseExt?.loseContext();
    cachedWebGLSupport = true;
    return true;
  } catch {
    cachedWebGLSupport = false;
    return false;
  }
}

export function canUse3D(
  renderMode: RenderMode,
  effectiveReducedMotion: boolean,
  webglSupported: boolean,
): boolean {
  if (!webglSupported) return false;
  if (renderMode === "2d") return false;
  if (effectiveReducedMotion) return false;
  return true;
}
