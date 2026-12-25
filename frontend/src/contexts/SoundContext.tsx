import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  type ReactNode,
} from "react";
import { playSfx, type SfxType } from "../lib/audio";
import { usePreferences } from "./PreferencesContext";

interface SoundContextValue {
  play: (type: SfxType) => void;
}

const SoundContext = createContext<SoundContextValue | null>(null);

export function SoundProvider({ children }: { children: ReactNode }) {
  const { preferences } = usePreferences();

  const play = useCallback(
    (type: SfxType) => {
      if (!preferences.soundEnabled) return;
      playSfx(type, preferences.soundVolume);
    },
    [preferences.soundEnabled, preferences.soundVolume],
  );

  const value = useMemo<SoundContextValue>(() => ({ play }), [play]);

  return <SoundContext.Provider value={value}>{children}</SoundContext.Provider>;
}

export function useSound(): SoundContextValue {
  const ctx = useContext(SoundContext);
  if (!ctx) {
    throw new Error("useSound must be used within SoundProvider");
  }
  return ctx;
}
