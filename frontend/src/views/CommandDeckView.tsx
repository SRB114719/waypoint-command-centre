import { useState, type FormEvent } from "react";
import { CheckIcon, PlusIcon, RefreshIcon } from "../components/Icons";
import { ReticlePanel } from "../components/ReticlePanel";
import type {
  Mission,
  MissionCreatePayload,
  MissionPriority,
  ProfileSummary,
  Project,
} from "../lib/api";
import {
  formatMissionCode,
  formatPlanetCode,
  getPriorityBadgeClass,
  getStatusBadgeClass,
  isSameLocalDay,
} from "../lib/format";

export interface CompletionFeedback {
  missionId: number;
  title: string;
  alreadyAwarded: boolean;
  xpDelta: number;
  totalXp: number;
  level: number;
}

interface CommandDeckViewProps {
  profile: ProfileSummary | null;
  projects: Project[];
  missions: Mission[];
  loading: boolean;
  globalError: string | null;
  completingId: number | null;
  feedbackByMission: Record<number, { alreadyAwarded: boolean; xpDelta: number }>;
  lastCompletion: CompletionFeedback | null;
  onRefresh: () => void;
  onCreateMission: (payload: MissionCreatePayload) => Promise<void>;
  onCompleteMission: (missionId: number) => Promise<void>;
  onOpenProjectMissions: (projectId: number) => void;
  onOpenAllMissions: () => void;
}

export function CommandDeckView({
  profile,
  projects,
  missions,
  loading,
  globalError,
  completingId,
  feedbackByMission,
  lastCompletion,
  onRefresh,
  onCreateMission,
  onCompleteMission,
  onOpenProjectMissions,
  onOpenAllMissions,
}: CommandDeckViewProps) {
  const [title, setTitle] = useState("");
  const [projectId, setProjectId] = useState<string>("");
  const [priority, setPriority] = useState<MissionPriority>("medium");
  const [xpReward, setXpReward] = useState<string>("50");
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const today = new Date();
  const totalMissions = profile ? profile.total_missions : missions.length;
  const completedCount = profile
    ? profile.completed_missions
    : missions.filter((m) => m.status === "completed").length;
  const pendingCount = Math.max(0, totalMissions - completedCount);
  const currentStreak = profile?.current_streak ?? 0;
  const totalXp = profile?.total_xp ?? 0;
  const level = profile?.level ?? 1;

  const todaysMissions = missions.filter(
    (m) =>
      m.status !== "completed" ||
      isSameLocalDay(m.completed_at, today) ||
      isSameLocalDay(m.created_at, today),
  );

  const xpIntoLevel = Math.max(totalXp, 0) % 100;
  const xpProgressPct = Math.min(100, xpIntoLevel);

  const projectById = new Map<number, Project>();
  projects.forEach((p) => projectById.set(p.id, p));

  const missionCountsByProject = new Map<number, { completed: number; total: number }>();
  for (const mission of missions) {
    if (mission.project_id === null) continue;
    const entry = missionCountsByProject.get(mission.project_id) ?? {
      completed: 0,
      total: 0,
    };
    entry.total += 1;
    if (mission.status === "completed") {
      entry.completed += 1;
    }
    missionCountsByProject.set(mission.project_id, entry);
  }

  const handleQuickAdd = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const trimmed = title.trim();
    if (!trimmed) {
      setFormError("Mission title is required.");
      return;
    }

    const parsedXp = Number.parseInt(xpReward, 10);
    if (!Number.isFinite(parsedXp) || parsedXp < 1 || parsedXp > 5000) {
      setFormError("XP reward must be between 1 and 5000.");
      return;
    }

    setSubmitting(true);
    setFormError(null);
    try {
      await onCreateMission({
        title: trimmed,
        project_id: projectId ? Number.parseInt(projectId, 10) : null,
        category: "engineering",
        priority,
        xp_reward: parsedXp,
      });
      setTitle("");
      setXpReward("50");
    } catch (err) {
      setFormError(err instanceof Error ? err.message : "Failed to create mission.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      <ReticlePanel className="p-5 sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-1.5">
            <div className="font-mono-tabular text-[11px] uppercase tracking-[0.18em] text-cyan">
              Sector 01 // Mission Briefing
            </div>
            <h2 className="font-display text-2xl font-semibold text-primary">
              Command Deck
            </h2>
            <p className="max-w-2xl text-sm leading-relaxed text-muted">
              Authoritative local telemetry synced from the FastAPI ledger for active
              orbital projects, mission execution, and idempotent XP awards.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onRefresh}
              disabled={loading}
              className="cmd-btn cmd-btn-ghost"
            >
              <RefreshIcon className="h-3.5 w-3.5" />
              <span>{loading ? "Syncing" : "Sync"}</span>
            </button>
            <button
              type="button"
              onClick={onOpenAllMissions}
              className="cmd-btn cmd-btn-cyan"
            >
              <span>All Missions</span>
            </button>
          </div>
        </div>

        <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-4">
          <div className="rounded-[3px] border border-hairline bg-navy/70 px-3.5 py-2.5">
            <div className="font-mono-tabular text-[10px] uppercase tracking-[0.14em] text-muted">
              Pending Queue
            </div>
            <div className="font-mono-tabular mt-1 text-xl font-semibold text-primary">
              {pendingCount}
            </div>
          </div>
          <div className="rounded-[3px] border border-hairline bg-navy/70 px-3.5 py-2.5">
            <div className="font-mono-tabular text-[10px] uppercase tracking-[0.14em] text-muted">
              Completed
            </div>
            <div className="font-mono-tabular mt-1 text-xl font-semibold text-cyan">
              {completedCount}
              <span className="ml-1 text-xs font-normal text-muted">
                / {totalMissions}
              </span>
            </div>
          </div>
          <div className="rounded-[3px] border border-hairline bg-navy/70 px-3.5 py-2.5">
            <div className="font-mono-tabular text-[10px] uppercase tracking-[0.14em] text-muted">
              Streak
            </div>
            <div className="font-mono-tabular mt-1 text-xl font-semibold text-primary">
              {currentStreak}
              <span className="ml-1 text-xs font-normal text-muted">d</span>
            </div>
          </div>
          <div className="rounded-[3px] border border-hairline bg-navy/70 px-3.5 py-2.5">
            <div className="font-mono-tabular text-[10px] uppercase tracking-[0.14em] text-muted">
              Active Planets
            </div>
            <div className="font-mono-tabular mt-1 text-xl font-semibold text-lavender">
              {projects.length}
            </div>
          </div>
        </div>
      </ReticlePanel>

      {globalError && (
        <div
          role="alert"
          className="rounded-[4px] border border-lavender/50 bg-lavender/10 px-4 py-2.5 font-mono-tabular text-xs text-lavender"
        >
          TELEMETRY ERROR: {globalError}
        </div>
      )}

      <ReticlePanel className="p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="font-mono-tabular text-[10px] uppercase tracking-[0.16em] text-muted">
              Progression Core
            </div>
            <div className="mt-1 flex items-baseline gap-3">
              <span className="font-display text-lg font-semibold text-primary">
                Level {profile ? String(level).padStart(2, "0") : "--"}
              </span>
              <span className="font-mono-tabular text-sm text-cyan">
                {profile ? `${totalXp} XP` : "— XP"}
              </span>
            </div>
          </div>
          <div className="font-mono-tabular flex flex-wrap items-center gap-2 text-[10px] uppercase tracking-[0.14em]">
            <span
              className={`rounded-[2px] border px-2 py-0.5 ${
                profile
                  ? "border-cyan/40 bg-cyan/10 text-cyan"
                  : "border-hairline bg-navy text-muted"
              }`}
            >
              {profile ? "Server Authoritative // /profile" : "Awaiting Profile"}
            </span>
            <span className="text-muted">
              {profile ? `${xpIntoLevel} / 100 XP TO LVL ${String(level + 1).padStart(2, "0")}` : "— / 100 XP"}
            </span>
          </div>
        </div>

        <div className="mt-3.5 h-2 w-full overflow-hidden rounded-[2px] border border-hairline bg-navy">
          <div
            className="h-full bg-violet transition-[width] duration-200"
            style={{ width: `${profile ? xpProgressPct : 0}%` }}
          />
        </div>

        {lastCompletion && (
          <div
            className={`mt-3.5 flex flex-wrap items-center justify-between gap-2 rounded-[3px] border px-3 py-2 font-mono-tabular text-[11px] ${
              lastCompletion.alreadyAwarded
                ? "border-lavender/40 bg-lavender/10 text-lavender"
                : "border-cyan/40 bg-cyan/10 text-cyan"
            }`}
          >
            <span>
              {formatMissionCode(lastCompletion.missionId)} // {lastCompletion.title}
            </span>
            <span>
              {lastCompletion.alreadyAwarded
                ? "already_awarded: true // xp_delta: +0 XP"
                : `already_awarded: false // xp_delta: +${lastCompletion.xpDelta} XP`}
            </span>
          </div>
        )}
      </ReticlePanel>

      <section aria-labelledby="planets-heading" className="space-y-3">
        <div className="flex items-center justify-between">
          <h3
            id="planets-heading"
            className="font-display text-sm font-semibold uppercase tracking-[0.08em] text-primary"
          >
            Project Planets
          </h3>
          <span className="font-mono-tabular text-[10px] uppercase tracking-[0.14em] text-muted">
            {projects.length} TRACKED // {missions.length} MISSIONS
          </span>
        </div>

        {projects.length === 0 ? (
          <ReticlePanel className="p-5">
            <p className="font-mono-tabular text-xs text-muted">
              {loading
                ? "Scanning planetary records..."
                : "No projects returned by GET /api/v1/projects. Run backend seed if database is empty."}
            </p>
          </ReticlePanel>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {projects.map((project, index) => {
              const counts = missionCountsByProject.get(project.id) ?? {
                completed: 0,
                total: 0,
              };
              const missionPct =
                counts.total > 0
                  ? Math.round((counts.completed / counts.total) * 100)
                  : 0;

              return (
                <ReticlePanel key={project.id} as="article" className="flex flex-col p-4">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono-tabular text-[10px] uppercase tracking-[0.14em] text-cyan">
                      {formatPlanetCode(index)}
                    </span>
                    <span className="font-mono-tabular rounded-[2px] border border-hairline bg-navy px-1.5 py-0.5 text-[10px] uppercase text-muted">
                      {project.status}
                    </span>
                  </div>
                  <h4 className="font-display mt-2 text-base font-semibold text-primary">
                    {project.name}
                  </h4>
                  <p className="mt-0.5 text-xs text-muted">{project.subtitle}</p>

                  <div className="mt-4 space-y-2">
                    <div className="space-y-1">
                      <div className="flex items-center justify-between font-mono-tabular text-[10px]">
                        <span className="text-muted">ORBIT PROGRESS</span>
                        <span className="text-primary">{project.progress_pct}%</span>
                      </div>
                      <div className="h-1.5 w-full overflow-hidden rounded-[2px] border border-hairline bg-navy">
                        <div
                          className="h-full bg-cyan"
                          style={{
                            width: `${Math.max(0, Math.min(100, project.progress_pct))}%`,
                          }}
                        />
                      </div>
                    </div>

                    <div className="flex items-center justify-between font-mono-tabular text-[10px]">
                      <span className="text-muted">LINKED MISSIONS</span>
                      <span className={counts.total > 0 ? "text-lavender" : "text-muted"}>
                        {counts.completed}/{counts.total}
                        {counts.total > 0 ? ` (${missionPct}%)` : ""}
                      </span>
                    </div>
                  </div>

                  <div className="mt-4 flex items-center justify-between border-t border-hairline pt-3">
                    <span className="font-mono-tabular text-[10px] uppercase tracking-[0.1em] text-muted">
                      {counts.total === 0
                        ? "NO ACTIVE TASKS"
                        : counts.completed === counts.total
                          ? "QUEUE CLEARED"
                          : `${counts.total - counts.completed} REMAINING`}
                    </span>
                    <button
                      type="button"
                      onClick={() => onOpenProjectMissions(project.id)}
                      className="font-mono-tabular text-[10px] uppercase tracking-[0.12em] text-cyan hover:text-primary"
                    >
                      Inspect →
                    </button>
                  </div>
                </ReticlePanel>
              );
            })}
          </div>
        )}
      </section>

      <div className="grid gap-5 lg:grid-cols-12">
        <ReticlePanel className="p-5 lg:col-span-5">
          <div className="mb-3 flex items-center justify-between border-b border-hairline pb-2.5">
            <h3 className="font-display text-sm font-semibold uppercase tracking-[0.08em] text-primary">
              Quick-Add Mission
            </h3>
            <span className="font-mono-tabular text-[10px] text-muted">
              POST /MISSIONS
            </span>
          </div>

          <form onSubmit={handleQuickAdd} className="space-y-3" noValidate>
            <div>
              <label
                htmlFor="quick-title"
                className="font-mono-tabular mb-1 block text-[10px] uppercase tracking-[0.14em] text-muted"
              >
                Title
              </label>
              <input
                id="quick-title"
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Ship idempotent webhook check"
                maxLength={200}
                className="cmd-input"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label
                  htmlFor="quick-project"
                  className="font-mono-tabular mb-1 block text-[10px] uppercase tracking-[0.14em] text-muted"
                >
                  Planet
                </label>
                <select
                  id="quick-project"
                  value={projectId}
                  onChange={(e) => setProjectId(e.target.value)}
                  className="cmd-input"
                >
                  <option value="">Unassigned</option>
                  {projects.map((p) => (
                    <option key={p.id} value={String(p.id)}>
                      {p.name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label
                  htmlFor="quick-priority"
                  className="font-mono-tabular mb-1 block text-[10px] uppercase tracking-[0.14em] text-muted"
                >
                  Priority
                </label>
                <select
                  id="quick-priority"
                  value={priority}
                  onChange={(e) => setPriority(e.target.value as MissionPriority)}
                  className="cmd-input"
                >
                  <option value="low">Low</option>
                  <option value="medium">Medium</option>
                  <option value="high">High</option>
                  <option value="critical">Critical</option>
                </select>
              </div>
            </div>

            <div className="flex items-end gap-3">
              <div className="w-28">
                <label
                  htmlFor="quick-xp"
                  className="font-mono-tabular mb-1 block text-[10px] uppercase tracking-[0.14em] text-muted"
                >
                  XP Reward
                </label>
                <input
                  id="quick-xp"
                  type="number"
                  min={1}
                  max={5000}
                  value={xpReward}
                  onChange={(e) => setXpReward(e.target.value)}
                  className="cmd-input font-mono-tabular"
                />
              </div>
              <button
                type="submit"
                disabled={submitting}
                className="cmd-btn cmd-btn-primary flex-1 py-2"
              >
                <PlusIcon className="h-3.5 w-3.5" />
                <span>{submitting ? "Dispatching..." : "Add Mission"}</span>
              </button>
            </div>

            {formError && (
              <p role="alert" className="font-mono-tabular text-[11px] text-lavender">
                {formError}
              </p>
            )}
          </form>
        </ReticlePanel>

        <ReticlePanel className="p-5 lg:col-span-7">
          <div className="mb-3 flex items-center justify-between border-b border-hairline pb-2.5">
            <h3 className="font-display text-sm font-semibold uppercase tracking-[0.08em] text-primary">
              Today&apos;s Missions
            </h3>
            <span className="font-mono-tabular text-[10px] uppercase tracking-[0.14em] text-muted">
              {todaysMissions.length} ACTIVE
            </span>
          </div>

          {todaysMissions.length === 0 ? (
            <p className="py-6 text-center font-mono-tabular text-xs text-muted">
              Queue clear. Dispatch a mission using Quick-Add.
            </p>
          ) : (
            <ul className="divide-y divide-[rgba(137,146,181,0.12)]">
              {todaysMissions.map((mission) => {
                const project =
                  mission.project_id !== null
                    ? projectById.get(mission.project_id)
                    : undefined;
                const feedback = feedbackByMission[mission.id];
                const isCompleted = mission.status === "completed";
                const isBusy = completingId === mission.id;

                return (
                  <li
                    key={mission.id}
                    className="flex flex-wrap items-center justify-between gap-3 py-3"
                  >
                    <div className="min-w-0 flex-1 space-y-1.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-mono-tabular text-[10px] text-muted">
                          {formatMissionCode(mission.id)}
                        </span>
                        <span
                          className={`font-mono-tabular rounded-[2px] border px-1.5 py-0.5 text-[9px] uppercase tracking-[0.1em] ${getPriorityBadgeClass(mission.priority)}`}
                        >
                          {mission.priority}
                        </span>
                        <span
                          className={`font-mono-tabular rounded-[2px] border px-1.5 py-0.5 text-[9px] uppercase tracking-[0.1em] ${getStatusBadgeClass(mission.status)}`}
                        >
                          {mission.status}
                        </span>
                        {project && (
                          <span className="font-mono-tabular text-[10px] text-lavender">
                            {project.name}
                          </span>
                        )}
                      </div>
                      <div
                        className={`text-sm font-medium ${
                          isCompleted ? "text-muted line-through" : "text-primary"
                        }`}
                      >
                        {mission.title}
                      </div>
                      {feedback ? (
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span
                            className={`font-mono-tabular rounded-[2px] border px-1.5 py-0.5 text-[10px] ${
                              feedback.alreadyAwarded
                                ? "border-lavender/40 bg-lavender/10 text-lavender"
                                : "border-cyan/40 bg-cyan/10 text-cyan"
                            }`}
                          >
                            {feedback.alreadyAwarded
                              ? "already_awarded: true · +0 XP"
                              : `already_awarded: false · +${feedback.xpDelta} XP`}
                          </span>
                        </div>
                      ) : isCompleted ? (
                        <span className="inline-block rounded-[2px] border border-hairline bg-navy px-1.5 py-0.5 font-mono-tabular text-[9px] uppercase tracking-[0.1em] text-muted">
                          XP Locked · Verify Idempotency
                        </span>
                      ) : null}
                    </div>

                    <div className="flex shrink-0 items-center gap-2.5">
                      <span className="font-mono-tabular text-xs font-medium text-cyan">
                        +{mission.xp_reward} XP
                      </span>
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => {
                          void onCompleteMission(mission.id);
                        }}
                        className={`cmd-btn ${
                          isCompleted ? "cmd-btn-ghost" : "cmd-btn-cyan"
                        }`}
                      >
                        <CheckIcon className="h-3.5 w-3.5" />
                        <span>
                          {isBusy
                            ? "..."
                            : isCompleted
                              ? "Verify XP"
                              : "Complete"}
                        </span>
                      </button>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </ReticlePanel>
      </div>
    </div>
  );
}
