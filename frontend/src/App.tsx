import { AnimatePresence, motion, MotionConfig } from "framer-motion";
import { useCallback, useEffect, useState } from "react";
import { Navigate, Route, Routes, useLocation, useNavigate } from "react-router-dom";
import { BootSequence } from "./components/BootSequence";
import { CommandPalette } from "./components/CommandPalette";
import { CloseIcon } from "./components/Icons";
import { Sidebar } from "./components/Sidebar";
import { SpacecraftViewport } from "./components/SpacecraftViewport";
import { TopBar } from "./components/TopBar";
import { usePreferences } from "./contexts/PreferencesContext";
import { RenderStatusProvider } from "./contexts/RenderStatusContext";
import { SoundProvider } from "./contexts/SoundContext";
import { useWorkspace, WorkspaceProvider } from "./contexts/WorkspaceContext";
import { getSectorByPath } from "./lib/sectors";
import { useSpatialRouteSync } from "./spatial";
import { AchievementsView } from "./views/AchievementsView";
import { ActivityLogsView } from "./views/ActivityLogsView";
import { CommandDeckView } from "./views/CommandDeckView";
import { CommunicationsArrayView } from "./views/CommunicationsArrayView";
import { GalaxyMapView } from "./views/GalaxyMapView";
import { MissionsView } from "./views/MissionsView";
import { ResearchLabView } from "./views/ResearchLabView";
import { SystemDiagnosticsView } from "./views/SystemDiagnosticsView";
import { SystemSettingsView } from "./views/SystemSettingsView";
import { VesselRoomStubView } from "./views/VesselRoomStubView";

const BOOT_SESSION_KEY = "waypoint.boot.session.v1";
const BOOT_SEEN_KEY = "waypoint.boot.seen.v1";

function getInitialBootState(
  bootSequenceEnabled: boolean,
  effectiveReducedMotion: boolean,
): { active: boolean; condensed: boolean } {
  if (typeof window === "undefined") return { active: false, condensed: false };
  if (!bootSequenceEnabled || effectiveReducedMotion) {
    return { active: false, condensed: false };
  }
  try {
    const sessionSeen = window.sessionStorage.getItem(BOOT_SESSION_KEY) === "1";
    if (sessionSeen) return { active: false, condensed: false };
    const seenBefore = window.localStorage.getItem(BOOT_SEEN_KEY) === "1";
    return { active: true, condensed: seenBefore };
  } catch {
    return { active: false, condensed: false };
  }
}

function Shell() {
  const location = useLocation();
  const navigate = useNavigate();
  const { preferences, effectiveReducedMotion } = usePreferences();
  const { linkState } = useWorkspace();
  useSpatialRouteSync();

  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileDrawerOpen, setMobileDrawerOpen] = useState(false);
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [easterEggNotice, setEasterEggNotice] = useState<string | null>(null);

  const [bootState, setBootState] = useState(() =>
    getInitialBootState(preferences.bootSequenceEnabled, effectiveReducedMotion),
  );

  const completeBoot = useCallback(() => {
    setBootState((prev) => ({ ...prev, active: false }));
    try {
      window.sessionStorage.setItem(BOOT_SESSION_KEY, "1");
      window.localStorage.setItem(BOOT_SEEN_KEY, "1");
    } catch {
      // Ignore storage errors in restricted browsing modes.
    }
  }, []);

  const replayBoot = useCallback(() => {
    setBootState({ active: true, condensed: false });
  }, []);

  const triggerQuickAdd = useCallback(() => {
    navigate("/");
    window.setTimeout(() => {
      const input = document.getElementById("quick-title");
      if (input instanceof HTMLInputElement) {
        input.scrollIntoView({ block: "center", behavior: effectiveReducedMotion ? "auto" : "smooth" });
        input.focus();
      }
    }, effectiveReducedMotion ? 20 : 240);
  }, [navigate, effectiveReducedMotion]);

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        setPaletteOpen((prev) => !prev);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, []);

  useEffect(() => {
    if (!easterEggNotice) return;
    const id = window.setTimeout(() => setEasterEggNotice(null), 5000);
    return () => window.clearTimeout(id);
  }, [easterEggNotice]);

  const currentSector = getSectorByPath(location.pathname);

  return (
    <div className="relative flex min-h-screen bg-space text-primary">
      <SpacecraftViewport />

      <div className="relative z-10 flex min-h-screen w-full">
        <Sidebar
          collapsed={sidebarCollapsed}
          mobileOpen={mobileDrawerOpen}
          onToggleCollapse={() => setSidebarCollapsed((prev) => !prev)}
          onOpenMobile={() => setMobileDrawerOpen(true)}
          onCloseMobile={() => setMobileDrawerOpen(false)}
          onOpenPalette={() => setPaletteOpen(true)}
        />

        <div className="flex min-w-0 flex-1 flex-col">
          <TopBar
            sectorCode={currentSector.code}
            sectorCoords={currentSector.coords}
            sectionLabel={currentSector.label}
            onOpenMobileMenu={() => setMobileDrawerOpen(true)}
            onOpenPalette={() => setPaletteOpen(true)}
            onReplayBoot={replayBoot}
          />

          <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 pb-20 lg:px-6 md:pb-8">
            <AnimatePresence mode="wait">
              <motion.div
                key={location.pathname}
                initial={effectiveReducedMotion ? false : { opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={effectiveReducedMotion ? undefined : { opacity: 0, y: -6 }}
                transition={
                  effectiveReducedMotion
                    ? { duration: 0 }
                    : { duration: 0.18, ease: "easeOut" }
                }
              >
                <Routes location={location}>
                  <Route path="/" element={<CommandDeckView />} />
                  <Route path="/missions" element={<MissionsView />} />
                  <Route path="/galaxy" element={<GalaxyMapView />} />
                  <Route path="/research" element={<ResearchLabView />} />
                  <Route path="/achievements" element={<AchievementsView />} />
                  <Route path="/comms" element={<CommunicationsArrayView />} />
                  <Route path="/logs" element={<ActivityLogsView />} />
                  <Route path="/diagnostics" element={<SystemDiagnosticsView />} />
                  <Route
                    path="/settings"
                    element={<SystemSettingsView onReplayBoot={replayBoot} />}
                  />
                  <Route path="/vessel/:roomId" element={<VesselRoomStubView />} />
                  <Route path="*" element={<Navigate to="/" replace />} />
                </Routes>
              </motion.div>
            </AnimatePresence>
          </main>
        </div>
      </div>

      {easterEggNotice && (
        <div
          role="status"
          className="fixed bottom-16 right-4 z-50 flex max-w-md items-center gap-3 rounded-[4px] border border-cyan/45 bg-navy/95 px-3.5 py-2.5 font-mono-tabular text-[11px] text-cyan shadow-hud-cyan backdrop-blur-md md:bottom-5"
        >
          <span>{easterEggNotice}</span>
          <button
            type="button"
            onClick={() => setEasterEggNotice(null)}
            aria-label="Dismiss status notice"
            className="text-muted hover:text-primary"
          >
            <CloseIcon className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      <CommandPalette
        open={paletteOpen}
        onClose={() => setPaletteOpen(false)}
        onReplayBoot={replayBoot}
        onTriggerQuickAdd={triggerQuickAdd}
        onEasterEggOutput={setEasterEggNotice}
      />

      <BootSequence
        active={bootState.active}
        condensed={bootState.condensed}
        reducedMotion={effectiveReducedMotion}
        linkState={linkState}
        onComplete={completeBoot}
      />
    </div>
  );
}

function App() {
  const { motionConfigValue } = usePreferences();

  return (
    <MotionConfig reducedMotion={motionConfigValue}>
      <SoundProvider>
        <WorkspaceProvider>
          <RenderStatusProvider>
            <Shell />
          </RenderStatusProvider>
        </WorkspaceProvider>
      </SoundProvider>
    </MotionConfig>
  );
}

export default App;
