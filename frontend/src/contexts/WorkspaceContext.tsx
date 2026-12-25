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
  createDispatch as createDispatchApi,
  createMission as createMissionApi,
  createNote as createNoteApi,
  deleteDispatch as deleteDispatchApi,
  deleteMission as deleteMissionApi,
  deleteNote as deleteNoteApi,
  fetchAchievements,
  fetchActivity,
  fetchDiagnostics,
  fetchDispatches,
  fetchHealth,
  fetchMissions,
  fetchNotes,
  fetchProfile,
  fetchProjects,
  updateDispatch as updateDispatchApi,
  updateMission as updateMissionApi,
  updateNote as updateNoteApi,
  updateProfile as updateProfileApi,
  updateProject as updateProjectApi,
  type AchievementRecord,
  type ActivityEntry,
  type ActivityKind,
  type DiagnosticsResponse,
  type Dispatch,
  type DispatchCreatePayload,
  type DispatchFilters,
  type DispatchUpdatePayload,
  type HealthResponse,
  type Mission,
  type MissionCreatePayload,
  type MissionUpdatePayload,
  type Note,
  type NoteCreatePayload,
  type NoteFilters,
  type NoteUpdatePayload,
  type ProfileSummary,
  type ProfileUpdatePayload,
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
  newlyUnlockedAchievements: string[];
}

interface WorkspaceContextValue {
  linkState: LinkState;
  health: HealthResponse | null;
  profile: ProfileSummary | null;
  projects: Project[];
  allMissions: Mission[];
  filteredMissions: Mission[];
  achievements: AchievementRecord[];
  activity: ActivityEntry[];
  notes: Note[];
  notesLoading: boolean;
  dispatches: Dispatch[];
  dispatchesLoading: boolean;
  diagnostics: DiagnosticsResponse | null;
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
  updateProfile: (payload: ProfileUpdatePayload) => Promise<void>;
  refreshActivity: (kind?: ActivityKind | "all") => Promise<void>;
  refreshNotes: (filters?: NoteFilters) => Promise<void>;
  createNote: (payload: NoteCreatePayload) => Promise<Note>;
  updateNote: (noteId: number, payload: NoteUpdatePayload) => Promise<Note>;
  deleteNote: (noteId: number) => Promise<void>;
  refreshDispatches: (filters?: DispatchFilters) => Promise<void>;
  createDispatch: (payload: DispatchCreatePayload) => Promise<Dispatch>;
  updateDispatch: (dispatchId: number, payload: DispatchUpdatePayload) => Promise<Dispatch>;
  deleteDispatch: (dispatchId: number) => Promise<void>;
  refreshDiagnostics: () => Promise<number | null>;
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
  const [achievements, setAchievements] = useState<AchievementRecord[]>([]);
  const [activity, setActivity] = useState<ActivityEntry[]>([]);
  const [notes, setNotes] = useState<Note[]>([]);
  const [notesLoading, setNotesLoading] = useState(false);
  const [dispatches, setDispatches] = useState<Dispatch[]>([]);
  const [dispatchesLoading, setDispatchesLoading] = useState(false);
  const [diagnostics, setDiagnostics] = useState<DiagnosticsResponse | null>(null);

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

    const [
      healthRes,
      profileRes,
      projectsRes,
      missionsRes,
      achievementsRes,
      activityRes,
      notesRes,
      dispatchesRes,
      diagnosticsRes,
    ] = await Promise.allSettled([
      fetchHealth(),
      fetchProfile(),
      fetchProjects(),
      fetchMissions(),
      fetchAchievements(),
      fetchActivity({ limit: 80 }),
      fetchNotes(),
      fetchDispatches(),
      fetchDiagnostics(),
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

    if (achievementsRes.status === "fulfilled") {
      setAchievements(achievementsRes.value);
    }

    if (activityRes.status === "fulfilled") {
      setActivity(activityRes.value);
    }

    if (notesRes.status === "fulfilled") {
      setNotes(notesRes.value);
    }

    if (dispatchesRes.status === "fulfilled") {
      setDispatches(dispatchesRes.value);
    }

    if (diagnosticsRes.status === "fulfilled") {
      setDiagnostics(diagnosticsRes.value);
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
    const [
      profileUpdated,
      allUpdated,
      filteredUpdated,
      achievementsUpdated,
      activityUpdated,
    ] = await Promise.all([
      fetchProfile(),
      fetchMissions(),
      fetchMissions({
        status: missionsStatusFilter,
        projectId: missionsProjectFilter,
      }),
      fetchAchievements(),
      fetchActivity({ limit: 80 }),
    ]);
    setProfile(profileUpdated);
    setAllMissions(allUpdated);
    setFilteredMissions(filteredUpdated);
    setAchievements(achievementsUpdated);
    setActivity(activityUpdated);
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

  const updateProfile = useCallback(
    async (payload: ProfileUpdatePayload) => {
      try {
        const updated = await updateProfileApi(payload);
        setProfile(updated);
        play("click");
      } catch (err) {
        play("error");
        throw err;
      }
    },
    [play],
  );

  const refreshActivity = useCallback(async (kind?: ActivityKind | "all") => {
    try {
      const entries = await fetchActivity({ limit: 100, kind });
      setActivity(entries);
    } catch (err) {
      setGlobalError(
        err instanceof Error ? err.message : "Unable to load activity ledger.",
      );
    }
  }, []);

  const refreshNotes = useCallback(async (filters?: NoteFilters) => {
    setNotesLoading(true);
    try {
      const items = await fetchNotes(filters);
      setNotes(items);
    } catch (err) {
      setGlobalError(
        err instanceof Error ? err.message : "Unable to load research notes.",
      );
    } finally {
      setNotesLoading(false);
    }
  }, []);

  const createNote = useCallback(
    async (payload: NoteCreatePayload) => {
      try {
        const created = await createNoteApi(payload);
        play("click");
        setNotes((prev) => [created, ...prev]);
        return created;
      } catch (err) {
        play("error");
        throw err;
      }
    },
    [play],
  );

  const updateNote = useCallback(
    async (noteId: number, payload: NoteUpdatePayload) => {
      try {
        const updated = await updateNoteApi(noteId, payload);
        play("click");
        setNotes((prev) => prev.map((n) => (n.id === noteId ? updated : n)));
        return updated;
      } catch (err) {
        play("error");
        throw err;
      }
    },
    [play],
  );

  const deleteNote = useCallback(
    async (noteId: number) => {
      try {
        await deleteNoteApi(noteId);
        play("click");
        setNotes((prev) => prev.filter((n) => n.id !== noteId));
      } catch (err) {
        play("error");
        throw err;
      }
    },
    [play],
  );

  const refreshDispatches = useCallback(async (filters?: DispatchFilters) => {
    setDispatchesLoading(true);
    try {
      const items = await fetchDispatches(filters);
      setDispatches(items);
    } catch (err) {
      setGlobalError(
        err instanceof Error ? err.message : "Unable to load communications array.",
      );
    } finally {
      setDispatchesLoading(false);
    }
  }, []);

  const createDispatch = useCallback(
    async (payload: DispatchCreatePayload) => {
      try {
        const created = await createDispatchApi(payload);
        play("click");
        setDispatches((prev) => {
          const next = [created, ...prev];
          next.sort((a, b) => Number(b.pinned) - Number(a.pinned));
          return next;
        });
        return created;
      } catch (err) {
        play("error");
        throw err;
      }
    },
    [play],
  );

  const updateDispatch = useCallback(
    async (dispatchId: number, payload: DispatchUpdatePayload) => {
      try {
        const updated = await updateDispatchApi(dispatchId, payload);
        play("click");
        setDispatches((prev) => {
          const next = prev.map((d) => (d.id === dispatchId ? updated : d));
          next.sort((a, b) => Number(b.pinned) - Number(a.pinned));
          return next;
        });
        return updated;
      } catch (err) {
        play("error");
        throw err;
      }
    },
    [play],
  );

  const deleteDispatch = useCallback(
    async (dispatchId: number) => {
      try {
        await deleteDispatchApi(dispatchId);
        play("click");
        setDispatches((prev) => prev.filter((d) => d.id !== dispatchId));
      } catch (err) {
        play("error");
        throw err;
      }
    },
    [play],
  );

  const refreshDiagnostics = useCallback(async (): Promise<number | null> => {
    const start = performance.now();
    try {
      const data = await fetchDiagnostics();
      const latencyMs = Math.round((performance.now() - start) * 10) / 10;
      setDiagnostics(data);
      play("click");
      return latencyMs;
    } catch (err) {
      play("error");
      setGlobalError(
        err instanceof Error ? err.message : "Diagnostics probe failed.",
      );
      return null;
    }
  }, [play]);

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
          newlyUnlockedAchievements: result.newly_unlocked_achievements ?? [],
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
      achievements,
      activity,
      notes,
      notesLoading,
      dispatches,
      dispatchesLoading,
      diagnostics,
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
      updateProfile,
      refreshActivity,
      refreshNotes,
      createNote,
      updateNote,
      deleteNote,
      refreshDispatches,
      createDispatch,
      updateDispatch,
      deleteDispatch,
      refreshDiagnostics,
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
      achievements,
      activity,
      notes,
      notesLoading,
      dispatches,
      dispatchesLoading,
      diagnostics,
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
      updateProfile,
      refreshActivity,
      refreshNotes,
      createNote,
      updateNote,
      deleteNote,
      refreshDispatches,
      createDispatch,
      updateDispatch,
      deleteDispatch,
      refreshDiagnostics,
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
