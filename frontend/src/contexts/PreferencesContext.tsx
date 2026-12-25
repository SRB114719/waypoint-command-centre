import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";

export type ReducedMotionOverride = "system" | "reduce" | "normal";
export type RenderMode = "auto" | "3d" | "2d";

export interface WaypointPreferences {
  soundEnabled: boolean;
  soundVolume: number;
  reducedMotionOverride: ReducedMotionOverride;
  renderMode: RenderMode;
  bootSequenceEnabled: boolean;
  companionEnabled: boolean;
}

const STORAGE_KEY = "waypoint.preferences.v1";

const DEFAULT_PREFERENCES: WaypointPreferences = {
  soundEnabled: true,
  soundVolume: 0.35,
  reducedMotionOverride: "system",
  renderMode: "auto",
  bootSequenceEnabled: true,
  companionEnabled: true,
};

function clampVolume(value: unknown): number {
  if (typeof value !== "number" || !Number.isFinite(value)) {
    return DEFAULT_PREFERENCES.soundVolume;
  }
  return Math.max(0, Math.min(1, value));
}

function readStoredPreferences(): WaypointPreferences {
  if (typeof window === "undefined") return DEFAULT_PREFERENCES;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_PREFERENCES;
    const parsed = JSON.parse(raw) as Partial<WaypointPreferences>;
    return {
      soundEnabled:
        typeof parsed.soundEnabled === "boolean"
          ? parsed.soundEnabled
          : DEFAULT_PREFERENCES.soundEnabled,
      soundVolume: clampVolume(parsed.soundVolume),
      reducedMotionOverride:
        parsed.reducedMotionOverride === "reduce" ||
        parsed.reducedMotionOverride === "normal" ||
        parsed.reducedMotionOverride === "system"
          ? parsed.reducedMotionOverride
          : DEFAULT_PREFERENCES.reducedMotionOverride,
      renderMode:
        parsed.renderMode === "3d" ||
        parsed.renderMode === "2d" ||
        parsed.renderMode === "auto"
          ? parsed.renderMode
          : DEFAULT_PREFERENCES.renderMode,
      bootSequenceEnabled:
        typeof parsed.bootSequenceEnabled === "boolean"
          ? parsed.bootSequenceEnabled
          : DEFAULT_PREFERENCES.bootSequenceEnabled,
      companionEnabled:
        typeof parsed.companionEnabled === "boolean"
          ? parsed.companionEnabled
          : DEFAULT_PREFERENCES.companionEnabled,
    };
  } catch {
    return DEFAULT_PREFERENCES;
  }
}

interface PreferencesContextValue {
  preferences: WaypointPreferences;
  systemReducedMotion: boolean;
  effectiveReducedMotion: boolean;
  motionConfigValue: "always" | "never" | "user";
  updatePreferences: (patch: Partial<WaypointPreferences>) => void;
  resetPreferences: () => void;
}

const PreferencesContext = createContext<PreferencesContextValue | null>(null);

export function PreferencesProvider({ children }: { children: ReactNode }) {
  const [preferences, setPreferences] = useState<WaypointPreferences>(
    readStoredPreferences,
  );
  const [systemReducedMotion, setSystemReducedMotion] = useState<boolean>(() => {
    if (typeof window === "undefined" || !window.matchMedia) return false;
    return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  });

  useEffect(() => {
    if (typeof window === "undefined" || !window.matchMedia) return;
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const handleChange = (event: MediaQueryListEvent) => {
      setSystemReducedMotion(event.matches);
    };
    mq.addEventListener("change", handleChange);
    return () => mq.removeEventListener("change", handleChange);
  }, []);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(preferences));
    } catch {
      // Ignore storage quota or privacy-mode failures.
    }
  }, [preferences]);

  const effectiveReducedMotion =
    preferences.reducedMotionOverride === "reduce"
      ? true
      : preferences.reducedMotionOverride === "normal"
        ? false
        : systemReducedMotion;

  const motionConfigValue: "always" | "never" | "user" =
    preferences.reducedMotionOverride === "reduce"
      ? "always"
      : preferences.reducedMotionOverride === "normal"
        ? "never"
        : "user";

  useEffect(() => {
    document.documentElement.dataset.reducedMotion = effectiveReducedMotion
      ? "true"
      : "false";
  }, [effectiveReducedMotion]);

  const updatePreferences = useCallback((patch: Partial<WaypointPreferences>) => {
    setPreferences((prev) => ({
      ...prev,
      ...patch,
      ...(patch.soundVolume !== undefined
        ? { soundVolume: clampVolume(patch.soundVolume) }
        : {}),
    }));
  }, []);

  const resetPreferences = useCallback(() => {
    setPreferences(DEFAULT_PREFERENCES);
  }, []);

  const value = useMemo<PreferencesContextValue>(
    () => ({
      preferences,
      systemReducedMotion,
      effectiveReducedMotion,
      motionConfigValue,
      updatePreferences,
      resetPreferences,
    }),
    [
      preferences,
      systemReducedMotion,
      effectiveReducedMotion,
      motionConfigValue,
      updatePreferences,
      resetPreferences,
    ],
  );

  return (
    <PreferencesContext.Provider value={value}>
      {children}
    </PreferencesContext.Provider>
  );
}

export function usePreferences(): PreferencesContextValue {
  const ctx = useContext(PreferencesContext);
  if (!ctx) {
    throw new Error("usePreferences must be used within PreferencesProvider");
  }
  return ctx;
}
