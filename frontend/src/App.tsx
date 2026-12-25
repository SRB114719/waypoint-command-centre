import { MotionConfig } from "framer-motion";
import { useState } from "react";
import { Navigate, Route, Routes, useLocation } from "react-router-dom";
import { Sidebar } from "./components/Sidebar";
import { TopBar } from "./components/TopBar";
import { usePreferences } from "./contexts/PreferencesContext";
import { SoundProvider } from "./contexts/SoundContext";
import { WorkspaceProvider } from "./contexts/WorkspaceContext";
import { getSectorByPath, SECTORS } from "./lib/sectors";
import { CommandDeckView } from "./views/CommandDeckView";
import { GalaxyMapView } from "./views/GalaxyMapView";
import { MissionsView } from "./views/MissionsView";
import { PlaceholderView } from "./views/PlaceholderView";

function Shell() {
  const location = useLocation();
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileDrawerOpen, setMobileDrawerOpen] = useState(false);

  const currentSector = getSectorByPath(location.pathname);

  return (
    <div className="flex min-h-screen bg-space text-primary">
      <Sidebar
        collapsed={sidebarCollapsed}
        mobileOpen={mobileDrawerOpen}
        onToggleCollapse={() => setSidebarCollapsed((prev) => !prev)}
        onOpenMobile={() => setMobileDrawerOpen(true)}
        onCloseMobile={() => setMobileDrawerOpen(false)}
      />

      <div className="flex min-w-0 flex-1 flex-col">
        <TopBar
          sectorCode={currentSector.code}
          sectionLabel={currentSector.label}
          onOpenMobileMenu={() => setMobileDrawerOpen(true)}
        />

        <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 pb-20 lg:px-6 md:pb-8">
          <Routes>
            <Route path="/" element={<CommandDeckView />} />
            <Route path="/missions" element={<MissionsView />} />
            <Route path="/galaxy" element={<GalaxyMapView />} />
            {SECTORS.filter((sector) => sector.placeholder).map((sector) => (
              <Route
                key={sector.id}
                path={sector.path}
                element={
                  <PlaceholderView
                    code={sector.code}
                    title={sector.label}
                    milestone={sector.milestone ?? "Standby"}
                    summary={sector.summary ?? ""}
                    plannedItems={sector.plannedItems ?? []}
                  />
                }
              />
            ))}
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </main>
      </div>
    </div>
  );
}

function App() {
  const { motionConfigValue } = usePreferences();

  return (
    <MotionConfig reducedMotion={motionConfigValue}>
      <SoundProvider>
        <WorkspaceProvider>
          <Shell />
        </WorkspaceProvider>
      </SoundProvider>
    </MotionConfig>
  );
}

export default App;
