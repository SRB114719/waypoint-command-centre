import { useCallback, useEffect, useState } from "react";
import { NAV_ITEMS, Sidebar, type NavSectionId } from "./components/Sidebar";
import { TopBar, type LinkState } from "./components/TopBar";
import {
  completeMission,
  createMission,
  deleteMission,
  fetchHealth,
  fetchMissions,
  fetchProfile,
  fetchProjects,
  updateMission,
  updateProject,
  type HealthResponse,
  type Mission,
  type MissionCreatePayload,
  type MissionUpdatePayload,
  type ProfileSummary,
  type Project,
  type ProjectUpdatePayload,
} from "./lib/api";
import {
  CommandDeckView,
  type CompletionFeedback,
} from "./views/CommandDeckView";
import { GalaxyMapView } from "./views/GalaxyMapView";
import { MissionsView } from "./views/MissionsView";
import { PlaceholderView } from "./views/PlaceholderView";

interface PlaceholderMeta {
  code: string;
  title: string;
  milestone: string;
  summary: string;
  plannedItems: string[];
}

const PLACEHOLDER_SECTIONS: Partial<Record<NavSectionId, PlaceholderMeta>> = {
  "research-lab": {
    code: "04",
    title: "Research Lab",
    milestone: "M2+ Standby",
    summary:
      "Structured engineering logbook and technical notes workspace backed by the existing Note SQLAlchemy model and portable tags_json metadata.",
    plannedItems: [
      "Project-linked markdown research notes",
      "Tag filtering backed by REST endpoints",
      "Reference linking to active missions",
    ],
  },
  achievements: {
    code: "05",
    title: "Achievements",
    milestone: "M2+ Standby",
    summary:
      "Backend-authoritative milestone commendations backed by the Achievement model with unique (user_id, code) unlock guarantees.",
    plannedItems: [
      "Server-computed unlock evaluation on mission completion",
      "Streak and XP tier commendation badges",
      "Unlock history timestamps in tabular JetBrains Mono",
    ],
  },
  "activity-logs": {
    code: "06",
    title: "Activity Logs",
    milestone: "M2+ Standby",
    summary:
      "Immutable chronological audit stream combining mission completions and authoritative XpTransaction ledger entries.",
    plannedItems: [
      "Idempotent XP transaction audit feed",
      "Mission status transition timestamps",
      "Filterable event category stream",
    ],
  },
  "system-settings": {
    code: "07",
    title: "System Settings",
    milestone: "M2+ Standby",
    summary:
      "Local single-user profile telemetry and diagnostic controls for API connectivity and motion preferences.",
    plannedItems: [
      "Local commander callsign & role configuration",
      "API endpoint diagnostics & schema revision readout",
      "Reduced-motion and density preferences",
    ],
  },
};

function App() {
  const [activeSection, setActiveSection] = useState<NavSectionId>("command-deck");
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileDrawerOpen, setMobileDrawerOpen] = useState(false);

  const [linkState, setLinkState] = useState<LinkState>("checking");
  const [health, setHealth] = useState<HealthResponse | null>(null);
  const [profile, setProfile] = useState<ProfileSummary | null>(null);
  const [projects, setProjects] = useState<Project[]>([]);
  const [allMissions, setAllMissions] = useState<Mission[]>([]);
  const [filteredMissions, setFilteredMissions] = useState<Mission[]>([]);

  const [missionsStatusFilter, setMissionsStatusFilter] = useState<string>("all");
  const [missionsProjectFilter, setMissionsProjectFilter] = useState<number | null>(null);

  const [loading, setLoading] = useState(true);
  const [filteredLoading, setFilteredLoading] = useState(false);
  const [globalError, setGlobalError] = useState<string | null>(null);
  const [completingId, setCompletingId] = useState<number | null>(null);
  const [deletingId, setDeletingId] = useState<number | null>(null);
  const [selectedPlanetId, setSelectedPlanetId] = useState<number | null>(null);

  const [feedbackByMission, setFeedbackByMission] = useState<
    Record<number, { alreadyAwarded: boolean; xpDelta: number }>
  >({});
  const [lastCompletion, setLastCompletion] = useState<CompletionFeedback | null>(null);

  const loadWorkspace = useCallback(async () => {
    setLoading(true);
    setGlobalError(null);
    setLinkState("checking");

    const [healthRes, profileRes, projectsRes, missionsRes] = await Promise.allSettled([
      fetchHealth(),
      fetchProfile(),
      fetchProjects(),
      fetchMissions(),
    ]);

    if (healthRes.status === "fulfilled") {
      setHealth(healthRes.value);
      setLinkState("online");
    } else {
      setHealth(null);
      setLinkState("offline");
    }

    const errors: string[] = [];

    if (profileRes.status === "fulfilled") {
      setProfile(profileRes.value);
    } else {
      setProfile(null);
      errors.push("Unable to load profile from /api/v1/profile");
    }

    if (projectsRes.status === "fulfilled") {
      setProjects(projectsRes.value);
    } else {
      errors.push("Unable to load projects from /api/v1/projects");
    }

    if (missionsRes.status === "fulfilled") {
      setAllMissions(missionsRes.value);
    } else {
      errors.push("Unable to load missions from /api/v1/missions");
    }

    if (errors.length > 0) {
      setGlobalError(errors.join(" | "));
    }

    setLoading(false);
  }, []);

  const loadFilteredMissions = useCallback(
    async (status: string, projectId: number | null) => {
      setFilteredLoading(true);
      try {
        const items = await fetchMissions({ status, projectId });
        setFilteredMissions(items);
      } catch (err) {
        setGlobalError(
          err instanceof Error ? err.message : "Unable to load filtered missions.",
        );
      } finally {
        setFilteredLoading(false);
      }
    },
    [],
  );

  const syncAfterMutation = useCallback(async () => {
    const [profileUpdated, allUpdated, filteredUpdated] = await Promise.all([
      fetchProfile(),
      fetchMissions(),
      fetchMissions({
        status: missionsStatusFilter,
        projectId: missionsProjectFilter,
      }),
    ]);
    setProfile(profileUpdated);
    setAllMissions(allUpdated);
    setFilteredMissions(filteredUpdated);
  }, [missionsStatusFilter, missionsProjectFilter]);

  useEffect(() => {
    void loadWorkspace();
  }, [loadWorkspace]);

  useEffect(() => {
    void loadFilteredMissions(missionsStatusFilter, missionsProjectFilter);
  }, [loadFilteredMissions, missionsStatusFilter, missionsProjectFilter]);

  const handleRefreshAll = useCallback(() => {
    void loadWorkspace();
    void loadFilteredMissions(missionsStatusFilter, missionsProjectFilter);
  }, [loadWorkspace, loadFilteredMissions, missionsStatusFilter, missionsProjectFilter]);

  const handleCreateMission = useCallback(
    async (payload: MissionCreatePayload) => {
      await createMission(payload);
      await syncAfterMutation();
    },
    [syncAfterMutation],
  );

  const handleUpdateMission = useCallback(
    async (missionId: number, payload: MissionUpdatePayload) => {
      await updateMission(missionId, payload);
      await syncAfterMutation();
    },
    [syncAfterMutation],
  );

  const handleDeleteMission = useCallback(
    async (missionId: number) => {
      setDeletingId(missionId);
      setGlobalError(null);
      try {
        await deleteMission(missionId);
        setFeedbackByMission((prev) => {
          if (!(missionId in prev)) return prev;
          const next = { ...prev };
          delete next[missionId];
          return next;
        });
        setLastCompletion((prev) => (prev?.missionId === missionId ? null : prev));
        await syncAfterMutation();
      } catch (err) {
        setGlobalError(
          err instanceof Error ? err.message : "Failed to delete mission.",
        );
      } finally {
        setDeletingId(null);
      }
    },
    [syncAfterMutation],
  );

  const handleCompleteMission = useCallback(
    async (missionId: number) => {
      setCompletingId(missionId);
      setGlobalError(null);
      try {
        const result = await completeMission(missionId);
        setProfile((prev) =>
          prev
            ? { ...prev, total_xp: result.total_xp, level: result.level }
            : prev,
        );
        setFeedbackByMission((prev) => ({
          ...prev,
          [missionId]: {
            alreadyAwarded: result.already_awarded,
            xpDelta: result.xp_delta,
          },
        }));
        setLastCompletion({
          missionId: result.mission.id,
          title: result.mission.title,
          alreadyAwarded: result.already_awarded,
          xpDelta: result.xp_delta,
          totalXp: result.total_xp,
          level: result.level,
        });
        await syncAfterMutation();
      } catch (err) {
        setGlobalError(
          err instanceof Error ? err.message : "Failed to complete mission.",
        );
      } finally {
        setCompletingId(null);
      }
    },
    [syncAfterMutation],
  );

  const handleUpdateProject = useCallback(
    async (projectId: number, payload: ProjectUpdatePayload) => {
      await updateProject(projectId, payload);
      const [projectsUpdated, profileUpdated] = await Promise.all([
        fetchProjects(),
        fetchProfile(),
      ]);
      setProjects(projectsUpdated);
      setProfile(profileUpdated);
    },
    [],
  );

  const handleInspectProject = (projectId: number) => {
    setSelectedPlanetId(projectId);
    setActiveSection("galaxy-map");
  };

  const handleOpenProjectMissions = (projectId: number) => {
    setMissionsProjectFilter(projectId);
    setMissionsStatusFilter("all");
    setActiveSection("missions");
  };

  const handleOpenAllMissions = () => {
    setActiveSection("missions");
  };

  const currentNav =
    NAV_ITEMS.find((item) => item.id === activeSection) ?? NAV_ITEMS[0];
  const placeholderMeta = PLACEHOLDER_SECTIONS[activeSection];

  return (
    <div className="flex min-h-screen bg-space text-primary">
      <Sidebar
        activeSection={activeSection}
        collapsed={sidebarCollapsed}
        mobileOpen={mobileDrawerOpen}
        onSelect={setActiveSection}
        onToggleCollapse={() => setSidebarCollapsed((prev) => !prev)}
        onOpenMobile={() => setMobileDrawerOpen(true)}
        onCloseMobile={() => setMobileDrawerOpen(false)}
      />

      <div className="flex min-w-0 flex-1 flex-col">
        <TopBar
          sectionLabel={currentNav.label}
          linkState={linkState}
          health={health}
          profile={profile}
          onOpenMobileMenu={() => setMobileDrawerOpen(true)}
          onRefresh={handleRefreshAll}
        />

        <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 pb-20 lg:px-6 md:pb-8">
          {activeSection === "command-deck" && (
            <CommandDeckView
              profile={profile}
              projects={projects}
              missions={allMissions}
              loading={loading}
              globalError={globalError}
              completingId={completingId}
              feedbackByMission={feedbackByMission}
              lastCompletion={lastCompletion}
              onRefresh={handleRefreshAll}
              onCreateMission={handleCreateMission}
              onCompleteMission={handleCompleteMission}
              onOpenProjectMissions={handleInspectProject}
              onOpenAllMissions={handleOpenAllMissions}
            />
          )}

          {activeSection === "galaxy-map" && (
            <GalaxyMapView
              projects={projects}
              missions={allMissions}
              selectedProjectId={selectedPlanetId}
              completingId={completingId}
              loading={loading}
              onSelectProject={setSelectedPlanetId}
              onCreateMission={handleCreateMission}
              onCompleteMission={handleCompleteMission}
              onUpdateProject={handleUpdateProject}
              onOpenProjectMissions={handleOpenProjectMissions}
            />
          )}

          {activeSection === "missions" && (
            <MissionsView
              key={missionsProjectFilter ?? "all"}
              projects={projects}
              missions={filteredMissions}
              allMissions={allMissions}
              loading={filteredLoading || loading}
              globalError={globalError}
              statusFilter={missionsStatusFilter}
              projectFilter={missionsProjectFilter}
              completingId={completingId}
              deletingId={deletingId}
              feedbackByMission={feedbackByMission}
              onStatusFilterChange={setMissionsStatusFilter}
              onProjectFilterChange={setMissionsProjectFilter}
              onRefresh={handleRefreshAll}
              onCreateMission={handleCreateMission}
              onUpdateMission={handleUpdateMission}
              onDeleteMission={handleDeleteMission}
              onCompleteMission={handleCompleteMission}
            />
          )}

          {placeholderMeta && (
            <PlaceholderView
              code={placeholderMeta.code}
              title={placeholderMeta.title}
              milestone={placeholderMeta.milestone}
              summary={placeholderMeta.summary}
              plannedItems={placeholderMeta.plannedItems}
              onReturnToDeck={() => setActiveSection("command-deck")}
            />
          )}
        </main>
      </div>
    </div>
  );
}

export default App;
