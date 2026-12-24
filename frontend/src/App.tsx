import { useCallback, useEffect, useState } from "react";
import { NAV_ITEMS, Sidebar, type NavSectionId } from "./components/Sidebar";
import { TopBar, type LinkState } from "./components/TopBar";
import {
  completeMission,
  createMission,
  fetchHealth,
  fetchMissions,
  fetchProjects,
  type HealthResponse,
  type Mission,
  type MissionCreatePayload,
  type Project,
} from "./lib/api";
import {
  CommandDeckView,
  type CompletionFeedback,
} from "./views/CommandDeckView";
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
  "galaxy-map": {
    code: "03",
    title: "Galaxy Map",
    milestone: "M2+ Standby",
    summary:
      "2D schematic star-chart view of active project planets, mission clusters, and orbital progress. Kept lightweight and strictly non-3D per repository scope.",
    plannedItems: [
      "2D SVG orbital layout driven by GET /api/v1/projects",
      "Planet status overlays linked to pending mission counts",
      "Direct drill-down into project-filtered mission queues",
    ],
  },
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

function deriveFallbackXp(missions: Mission[]): { totalXp: number; level: number } {
  const totalXp = missions.reduce(
    (sum, mission) => (mission.status === "completed" ? sum + mission.xp_reward : sum),
    0,
  );
  return {
    totalXp,
    level: Math.floor(Math.max(totalXp, 0) / 100) + 1,
  };
}

function App() {
  const [activeSection, setActiveSection] = useState<NavSectionId>("command-deck");
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileDrawerOpen, setMobileDrawerOpen] = useState(false);

  const [linkState, setLinkState] = useState<LinkState>("checking");
  const [health, setHealth] = useState<HealthResponse | null>(null);
  const [projects, setProjects] = useState<Project[]>([]);
  const [allMissions, setAllMissions] = useState<Mission[]>([]);
  const [filteredMissions, setFilteredMissions] = useState<Mission[]>([]);

  const [missionsStatusFilter, setMissionsStatusFilter] = useState<string>("all");
  const [missionsProjectFilter, setMissionsProjectFilter] = useState<number | null>(null);

  const [loading, setLoading] = useState(true);
  const [filteredLoading, setFilteredLoading] = useState(false);
  const [globalError, setGlobalError] = useState<string | null>(null);
  const [completingId, setCompletingId] = useState<number | null>(null);

  const [authoritativeXp, setAuthoritativeXp] = useState<{
    totalXp: number;
    level: number;
  } | null>(null);
  const [feedbackByMission, setFeedbackByMission] = useState<
    Record<number, { alreadyAwarded: boolean; xpDelta: number }>
  >({});
  const [lastCompletion, setLastCompletion] = useState<CompletionFeedback | null>(null);

  const loadWorkspace = useCallback(async () => {
    setLoading(true);
    setGlobalError(null);
    setLinkState("checking");

    const [healthRes, projectsRes, missionsRes] = await Promise.allSettled([
      fetchHealth(),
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
      const [allUpdated, filteredUpdated] = await Promise.all([
        fetchMissions(),
        fetchMissions({
          status: missionsStatusFilter,
          projectId: missionsProjectFilter,
        }),
      ]);
      setAllMissions(allUpdated);
      setFilteredMissions(filteredUpdated);
    },
    [missionsStatusFilter, missionsProjectFilter],
  );

  const handleCompleteMission = useCallback(
    async (missionId: number) => {
      setCompletingId(missionId);
      setGlobalError(null);
      try {
        const result = await completeMission(missionId);
        setAuthoritativeXp({
          totalXp: result.total_xp,
          level: result.level,
        });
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

        setAllMissions((prev) =>
          prev.map((item) => (item.id === result.mission.id ? result.mission : item)),
        );
        const filteredUpdated = await fetchMissions({
          status: missionsStatusFilter,
          projectId: missionsProjectFilter,
        });
        setFilteredMissions(filteredUpdated);
      } catch (err) {
        setGlobalError(
          err instanceof Error ? err.message : "Failed to complete mission.",
        );
      } finally {
        setCompletingId(null);
      }
    },
    [missionsStatusFilter, missionsProjectFilter],
  );

  const handleOpenProjectMissions = (projectId: number) => {
    setMissionsProjectFilter(projectId);
    setMissionsStatusFilter("all");
    setActiveSection("missions");
  };

  const handleOpenAllMissions = () => {
    setActiveSection("missions");
  };

  const fallbackXp = deriveFallbackXp(allMissions);
  const displayXp = authoritativeXp ?? fallbackXp;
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
          totalXp={displayXp.totalXp}
          level={displayXp.level}
          xpAuthoritative={authoritativeXp !== null}
          onOpenMobileMenu={() => setMobileDrawerOpen(true)}
          onRefresh={handleRefreshAll}
        />

        <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 pb-20 lg:px-6 md:pb-8">
          {activeSection === "command-deck" && (
            <CommandDeckView
              projects={projects}
              missions={allMissions}
              totalXp={displayXp.totalXp}
              level={displayXp.level}
              xpAuthoritative={authoritativeXp !== null}
              loading={loading}
              globalError={globalError}
              completingId={completingId}
              feedbackByMission={feedbackByMission}
              lastCompletion={lastCompletion}
              onRefresh={handleRefreshAll}
              onCreateMission={handleCreateMission}
              onCompleteMission={handleCompleteMission}
              onOpenProjectMissions={handleOpenProjectMissions}
              onOpenAllMissions={handleOpenAllMissions}
            />
          )}

          {activeSection === "missions" && (
            <MissionsView
              key={missionsProjectFilter ?? "all"}
              projects={projects}
              missions={filteredMissions}
              loading={filteredLoading || loading}
              statusFilter={missionsStatusFilter}
              projectFilter={missionsProjectFilter}
              completingId={completingId}
              feedbackByMission={feedbackByMission}
              onStatusFilterChange={setMissionsStatusFilter}
              onProjectFilterChange={setMissionsProjectFilter}
              onRefresh={handleRefreshAll}
              onCreateMission={handleCreateMission}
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
