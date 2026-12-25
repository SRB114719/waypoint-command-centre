import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import {
  completeMission as completeMissionApi,
  createMission as createMissionApi,
  deleteMission as deleteMissionApi,
  fetchHealth,
  fetchMissions,
  fetchProfile,
  fetchProjects,
  updateMission as updateMissionApi,
  updateProject as updateProjectApi,
  type HealthResponse,
  type Mission,
  type MissionCreatePayload,
  type MissionUpdatePayload,
  type ProfileSummary,
  type Project,
  type ProjectUpdatePayload,
} from "../lib/api";
import { useSound } from "./SoundContext";

export type LinkState = "checking" | "online" | "offline";

export interface CompletionFeedback {
  missionId: number;
  title: string;
  alreadyAwarded: boolean;
  xpDelta: number;
  totalXp: number;
  level: number;
}

interface WorkspaceContextValue {
  linkState: LinkState;
  health: HealthResponse | null;
  profile: ProfileSummary | null;
  projects: Project[];
  allMissions: Mission[];
  filteredMissions: Mission[];
  missionsStatusFilter: string;
  missionsProjectFilter: number | null;
  loading: boolean;
  filteredLoading: boolean;
  globalError: string | null;
  completingId: number | null;
  deletingId: number | null;
  feedbackByMission: Record<number, { alreadyAwarded: boolean; xpDelta: number }>;
  lastCompletion: CompletionFeedback | null;
  setMissionsStatusFilter: (status: string) => void;
  setMissionsProjectFilter: (projectId: number | null) => void;
  refreshAll: () => void;
  createMission: (payload: MissionCreatePayload) => Promise<void>;
  updateMission: (missionId: number, payload: MissionUpdatePayload) => Promise<void>;
  deleteMission: (missionId: number) => Promise<void>;
  completeMission: (missionId: number) => Promise<void>;
  updateProject: (projectId: number, payload: ProjectUpdatePayload) => Promise<void>;
}

const WorkspaceContext = createContext<WorkspaceContextValue | null>(null);

export function WorkspaceProvider({ children }: { children: ReactNode }) {
  const { play } = useSound();

  const [linkState, setLinkState] = useState<LinkState>("checking");
  const [health, setHealth] = useState<HealthResponse | null>(null);
  const [profile, setProfile] = useState<ProfileSummary | null>(null);
  const [projects, setProjects] = useState<Project[]>([]);
  const [allMissions, setAllMissions] = useState<Mission[]>([]);
  const [filteredMissions, setFilteredMissions] = useState<Mission[]>([]);

  const [missionsStatusFilter, setMissionsStatusFilter] = useState<string>("all");
  const [missionsProjectFilter, setMissionsProjectFilter] = useState<number | null>(
    null,
  );

  const [loading, setLoading] = useState(true);
  const [filteredLoading, setFilteredLoading] = useState(false);
  const [globalError, setGlobalError] = useState<string | null>(null);
  const [completingId, setCompletingId] = useState<number | null>(null);
  const [deletingId, setDeletingId] = useState<number | null>(null);

  const [feedbackByMission, setFeedbackByMission] = useState<
    Record<number, { alreadyAwarded: boolean; xpDelta: number }>
  >({});
  const [lastCompletion, setLastCompletion] = useState<CompletionFeedback | null>(
    null,
  );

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

  const refreshAll = useCallback(() => {
    play("click");
    void loadWorkspace();
    void loadFilteredMissions(missionsStatusFilter, missionsProjectFilter);
  }, [play, loadWorkspace, loadFilteredMissions, missionsStatusFilter, missionsProjectFilter]);

  const createMission = useCallback(
    async (payload: MissionCreatePayload) => {
      try {
        await createMissionApi(payload);
        play("click");
        await syncAfterMutation();
      } catch (err) {
        play("error");
        throw err;
      }
    },
    [play, syncAfterMutation],
  );

  const updateMission = useCallback(
    async (missionId: number, payload: MissionUpdatePayload) => {
      try {
        await updateMissionApi(missionId, payload);
        play("click");
        await syncAfterMutation();
      } catch (err) {
        play("error");
        throw err;
      }
    },
    [play, syncAfterMutation],
  );

  const deleteMission = useCallback(
    async (missionId: number) => {
      setDeletingId(missionId);
      setGlobalError(null);
      try {
        await deleteMissionApi(missionId);
        play("click");
        setFeedbackByMission((prev) => {
          if (!(missionId in prev)) return prev;
          const next = { ...prev };
          delete next[missionId];
          return next;
        });
        setLastCompletion((prev) => (prev?.missionId === missionId ? null : prev));
        await syncAfterMutation();
      } catch (err) {
        play("error");
        setGlobalError(
          err instanceof Error ? err.message : "Failed to delete mission.",
        );
      } finally {
        setDeletingId(null);
      }
    },
    [play, syncAfterMutation],
  );

  const completeMission = useCallback(
    async (missionId: number) => {
      setCompletingId(missionId);
      setGlobalError(null);
      try {
        const result = await completeMissionApi(missionId);
        play(result.already_awarded ? "click" : "complete");
        setProfile((prev) =>
          prev ? { ...prev, total_xp: result.total_xp, level: result.level } : prev,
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
        play("error");
        setGlobalError(
          err instanceof Error ? err.message : "Failed to complete mission.",
        );
      } finally {
        setCompletingId(null);
      }
    },
    [play, syncAfterMutation],
  );

  const updateProject = useCallback(
    async (projectId: number, payload: ProjectUpdatePayload) => {
      try {
        await updateProjectApi(projectId, payload);
        play("click");
        const [projectsUpdated, profileUpdated] = await Promise.all([
          fetchProjects(),
          fetchProfile(),
        ]);
        setProjects(projectsUpdated);
        setProfile(profileUpdated);
      } catch (err) {
        play("error");
        throw err;
      }
    },
    [play],
  );

  const value = useMemo<WorkspaceContextValue>(
    () => ({
      linkState,
      health,
      profile,
      projects,
      allMissions,
      filteredMissions,
      missionsStatusFilter,
      missionsProjectFilter,
      loading,
      filteredLoading,
      globalError,
      completingId,
      deletingId,
      feedbackByMission,
      lastCompletion,
      setMissionsStatusFilter,
      setMissionsProjectFilter,
      refreshAll,
      createMission,
      updateMission,
      deleteMission,
      completeMission,
      updateProject,
    }),
    [
      linkState,
      health,
      profile,
      projects,
      allMissions,
      filteredMissions,
      missionsStatusFilter,
      missionsProjectFilter,
      loading,
      filteredLoading,
      globalError,
      completingId,
      deletingId,
      feedbackByMission,
      lastCompletion,
      refreshAll,
      createMission,
      updateMission,
      deleteMission,
      completeMission,
      updateProject,
    ],
  );

  return (
    <WorkspaceContext.Provider value={value}>{children}</WorkspaceContext.Provider>
  );
}

export function useWorkspace(): WorkspaceContextValue {
  const ctx = useContext(WorkspaceContext);
  if (!ctx) {
    throw new Error("useWorkspace must be used within WorkspaceProvider");
  }
  return ctx;
}
