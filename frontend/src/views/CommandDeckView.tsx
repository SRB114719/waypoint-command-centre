import { useState, type FormEvent } from "react";
import { useNavigate } from "react-router-dom";
import { AsciiHeaderStrip } from "../components/AsciiHeaderStrip";
import { CheckIcon, PlusIcon, RefreshIcon } from "../components/Icons";
import { PixelEmblem } from "../components/PixelEmblem";
import { ReticlePanel } from "../components/ReticlePanel";
import { useWorkspace } from "../contexts/WorkspaceContext";
import type { MissionPriority, Project } from "../lib/api";
import {
  formatMissionCode,
  formatPlanetCode,
  getPriorityBadgeClass,
  getStatusBadgeClass,
  isSameLocalDay,
} from "../lib/format";

function getRankTitle(level: number): string {
  if (level >= 15) return "Orbital Architect";
  if (level >= 10) return "Station Director";
  if (level >= 5) return "Flight Commander";
  if (level >= 3) return "Navigator";
  return "Ensign";
}

function getRailClass(priority: string, status: string): string {
  if (status === "completed") return "border-l-cyan";
  switch (priority) {
    case "critical":
      return "border-l-lavender";
    case "high":
      return "border-l-violet";
    case "medium":
      return "border-l-cyan/60";
    default:
      return "border-l-muted/40";
  }
}

export function CommandDeckView() {
  const navigate = useNavigate();
  const {
    profile,
    projects,
    allMissions: missions,
    loading,
    globalError,
    completingId,
    feedbackByMission,
    lastCompletion,
    refreshAll,
    createMission,
    completeMission,
  } = useWorkspace();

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
  const filledSegments = profile ? Math.round(xpIntoLevel / 10) : 0;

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
      await createMission({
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
      <ReticlePanel variant="holographic" className="p-5 sm:p-6">
        <AsciiHeaderStrip
          code="SEC-01"
          label="BRIDGE TELEMETRY"
          status={profile ? "SYNCED" : "STANDBY"}
          className="mb-4"
        />

        <div className="grid gap-5 lg:grid-cols-12">
          <div className="flex flex-col justify-between gap-5 lg:col-span-7">
            <div className="space-y-2">
              <h2 className="font-display text-2xl font-semibold tracking-tight text-primary sm:text-3xl">
                Command Deck
              </h2>
              <p className="max-w-xl text-sm leading-relaxed text-muted">
                Primary station bridge displaying live orbital projects, authoritative
                XP progression, and active mission uplink.
              </p>
              <div className="flex flex-wrap items-center gap-2 pt-1">
                <button
                  type="button"
                  onClick={refreshAll}
                  disabled={loading}
                  className="cmd-btn cmd-btn-ghost"
                >
                  <RefreshIcon className="h-3.5 w-3.5" />
                  <span>{loading ? "Syncing" : "Sync"}</span>
                </button>
                <button
                  type="button"
                  onClick={() => navigate("/missions")}
                  className="cmd-btn cmd-btn-cyan"
                >
                  <span>Mission Control</span>
                </button>
                <button
                  type="button"
                  onClick={() => navigate("/galaxy")}
                  className="cmd-btn cmd-btn-ghost"
                >
                  <span>Galaxy Map</span>
                </button>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
              <div className="rounded-[3px] border border-hairline bg-navy/80 px-3 py-2.5">
                <div className="font-mono-tabular text-[9px] uppercase tracking-[0.16em] text-muted">
                  Pending
                </div>
                <div className="font-mono-tabular mt-1 text-xl font-semibold text-primary">
                  {pendingCount}
                </div>
              </div>
              <div className="rounded-[3px] border border-hairline bg-navy/80 px-3 py-2.5">
                <div className="font-mono-tabular text-[9px] uppercase tracking-[0.16em] text-muted">
                  Completed
                </div>
                <div className="font-mono-tabular mt-1 text-xl font-semibold text-cyan">
                  {completedCount}
                  <span className="ml-1 text-[11px] font-normal text-muted">
                    /{totalMissions}
                  </span>
                </div>
              </div>
              <div className="rounded-[3px] border border-hairline bg-navy/80 px-3 py-2.5">
                <div className="font-mono-tabular text-[9px] uppercase tracking-[0.16em] text-muted">
                  Streak
                </div>
                <div className="font-mono-tabular mt-1 text-xl font-semibold text-primary">
                  {currentStreak}
                  <span className="ml-1 text-[11px] font-normal text-muted">d</span>
                </div>
              </div>
              <div className="rounded-[3px] border border-hairline bg-navy/80 px-3 py-2.5">
                <div className="font-mono-tabular text-[9px] uppercase tracking-[0.16em] text-muted">
                  Planets
                </div>
                <div className="font-mono-tabular mt-1 text-xl font-semibold text-lavender">
                  {projects.length}
                </div>
              </div>
            </div>
          </div>

          <div className="flex flex-col justify-between rounded-[4px] border border-violet/40 bg-navy/85 p-4 lg:col-span-5">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="flex h-11 w-11 items-center justify-center rounded-[3px] border border-violet/40 bg-panel">
                  <PixelEmblem variant="rank" level={level} size={26} />
                </div>
                <div>
                  <div className="font-mono-tabular text-[9px] uppercase tracking-[0.16em] text-lavender">
                    {profile ? getRankTitle(level) : "Awaiting Profile"}
                  </div>
                  <div className="mt-0.5 flex items-baseline gap-2.5">
                    <span className="font-display text-xl font-semibold text-primary">
                      LVL {profile ? String(level).padStart(2, "0") : "--"}
                    </span>
                    <span className="font-mono-tabular text-sm font-medium text-cyan">
                      {profile ? `${totalXp} XP` : "— XP"}
                    </span>
                  </div>
                </div>
              </div>
              <span className="rounded-[2px] border border-cyan/35 bg-cyan/10 px-1.5 py-0.5 font-mono-tabular text-[9px] uppercase tracking-[0.12em] text-cyan">
                {profile ? "Auth" : "Wait"}
              </span>
            </div>

            <div className="mt-5 space-y-2">
              <div className="flex items-center justify-between font-mono-tabular text-[10px] uppercase tracking-[0.12em]">
                <span className="text-muted">Tier Progress</span>
                <span className="text-primary">
                  {profile
                    ? `${xpIntoLevel}/100 XP → LVL ${String(level + 1).padStart(2, "0")}`
                    : "— / 100 XP"}
                </span>
              </div>
              <div
                className="grid grid-cols-10 gap-1"
                role="progressbar"
                aria-valuenow={profile ? xpIntoLevel : 0}
                aria-valuemin={0}
                aria-valuemax={100}
                aria-label="XP progress to next level"
              >
                {Array.from({ length: 10 }, (_, idx) => {
                  const filled = idx < filledSegments;
                  return (
                    <span
                      key={idx}
                      className={`h-2.5 rounded-[1px] border ${
                        filled
                          ? "border-lavender/70 bg-violet"
                          : "border-hairline bg-panel/60"
                      }`}
                    />
                  );
                })}
              </div>
            </div>

            <div className="mt-4 flex items-center justify-between border-t border-hairline pt-2.5 font-mono-tabular text-[9px] uppercase tracking-[0.14em] text-muted">
              <span>Server Authoritative</span>
              <span>GET /api/v1/profile</span>
            </div>
          </div>
        </div>

        {lastCompletion && (
          <div
            className={`mt-4 flex flex-wrap items-center justify-between gap-2 rounded-[3px] border px-3.5 py-2 font-mono-tabular text-[11px] ${
              lastCompletion.alreadyAwarded
                ? "border-lavender/45 bg-lavender/10 text-lavender"
                : "border-cyan/45 bg-cyan/10 text-cyan"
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

      {globalError && (
        <div
          role="alert"
          className="rounded-[4px] border border-lavender/50 bg-lavender/10 px-4 py-2.5 font-mono-tabular text-xs text-lavender"
        >
          TELEMETRY ERROR: {globalError}
        </div>
      )}

      <section aria-labelledby="planets-heading" className="space-y-3">
        <AsciiHeaderStrip
          code="ORBITAL"
          label="PROJECT PLANETS"
          status={`${projects.length} TRACKED // ${missions.length} MISSIONS`}
          accent="cyan"
        />
        <h3 id="planets-heading" className="sr-only">
          Project Planets
        </h3>

        {projects.length === 0 ? (
          <ReticlePanel variant="inset" className="p-5">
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
              const ringCirc = 2 * Math.PI * 14;
              const ringDash =
                (Math.max(0, Math.min(100, project.progress_pct)) / 100) * ringCirc;

              return (
                <ReticlePanel
                  key={project.id}
                  as="article"
                  variant="telemetry"
                  className="flex flex-col p-4"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2">
                        <span className="font-mono-tabular text-[10px] uppercase tracking-[0.14em] text-cyan">
                          {formatPlanetCode(index)}
                        </span>
                        <span className="font-mono-tabular rounded-[2px] border border-hairline bg-navy px-1.5 py-0.5 text-[9px] uppercase tracking-[0.1em] text-muted">
                          {project.status}
                        </span>
                      </div>
                      <h4 className="font-display mt-2 truncate text-base font-semibold text-primary">
                        {project.name}
                      </h4>
                      <p className="mt-0.5 truncate text-xs text-muted">
                        {project.subtitle}
                      </p>
                    </div>

                    <svg
                      width="38"
                      height="38"
                      viewBox="0 0 38 38"
                      className="shrink-0"
                      aria-hidden="true"
                    >
                      <circle
                        cx="19"
                        cy="19"
                        r="14"
                        fill="none"
                        stroke="rgba(137,146,181,0.2)"
                        strokeWidth="2.5"
                      />
                      <circle
                        cx="19"
                        cy="19"
                        r="14"
                        fill="none"
                        stroke="#65DDF5"
                        strokeWidth="2.5"
                        strokeDasharray={`${ringDash} ${ringCirc}`}
                        transform="rotate(-90 19 19)"
                      />
                      <text
                        x="19"
                        y="22"
                        textAnchor="middle"
                        fontFamily="JetBrains Mono, monospace"
                        fontSize="8"
                        fill="#E6E9FF"
                      >
                        {project.progress_pct}
                      </text>
                    </svg>
                  </div>

                  <div className="mt-4 space-y-2 rounded-[3px] border border-hairline bg-navy/65 px-3 py-2.5">
                    <div className="flex items-center justify-between font-mono-tabular text-[10px]">
                      <span className="text-muted">ORBIT PROGRESS</span>
                      <span className="text-primary">{project.progress_pct}%</span>
                    </div>
                    <div className="h-1.5 w-full overflow-hidden rounded-[2px] border border-hairline bg-space">
                      <div
                        className="h-full bg-cyan"
                        style={{
                          width: `${Math.max(0, Math.min(100, project.progress_pct))}%`,
                        }}
                      />
                    </div>
                    <div className="flex items-center justify-between font-mono-tabular text-[10px]">
                      <span className="text-muted">MISSIONS</span>
                      <span className={counts.total > 0 ? "text-lavender" : "text-muted"}>
                        {counts.completed}/{counts.total}
                        {counts.total > 0 ? ` (${missionPct}%)` : ""}
                      </span>
                    </div>
                  </div>

                  <div className="mt-3.5 flex items-center justify-between pt-1">
                    <span className="font-mono-tabular text-[10px] uppercase tracking-[0.1em] text-muted">
                      {counts.total === 0
                        ? "No Active Tasks"
                        : counts.completed === counts.total
                          ? "Queue Cleared"
                          : `${counts.total - counts.completed} Remaining`}
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        navigate(`/galaxy?planet=${encodeURIComponent(project.slug)}`)
                      }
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
        <ReticlePanel
          variant="telemetry"
          accent="violet"
          className="p-5 lg:col-span-5"
        >
          <div className="mb-3 flex items-center justify-between border-b border-hairline pb-2.5">
            <h3 className="font-display text-sm font-semibold uppercase tracking-[0.08em] text-primary">
              Mission Uplink
            </h3>
            <span className="font-mono-tabular text-[10px] text-lavender">
              QUICK ADD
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
              Today&apos;s Briefing Queue
            </h3>
            <span className="font-mono-tabular text-[10px] uppercase tracking-[0.14em] text-cyan">
              {todaysMissions.length} ACTIVE
            </span>
          </div>

          {todaysMissions.length === 0 ? (
            <p className="py-8 text-center font-mono-tabular text-xs text-muted">
              Queue clear. Dispatch a mission via Mission Uplink.
            </p>
          ) : (
            <ul className="space-y-2.5">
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
                    className={`flex flex-wrap items-center justify-between gap-3 rounded-[3px] border border-hairline border-l-2 bg-navy/60 px-3.5 py-3 transition-colors hover:border-cyan/30 ${getRailClass(mission.priority, mission.status)}`}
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
                        <span
                          className={`inline-block font-mono-tabular rounded-[2px] border px-1.5 py-0.5 text-[10px] ${
                            feedback.alreadyAwarded
                              ? "border-lavender/40 bg-lavender/10 text-lavender"
                              : "border-cyan/40 bg-cyan/10 text-cyan"
                          }`}
                        >
                          {feedback.alreadyAwarded
                            ? "already_awarded: true · +0 XP"
                            : `already_awarded: false · +${feedback.xpDelta} XP`}
                        </span>
                      ) : isCompleted ? (
                        <span className="inline-block rounded-[2px] border border-hairline bg-panel px-1.5 py-0.5 font-mono-tabular text-[9px] uppercase tracking-[0.1em] text-muted">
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
                          void completeMission(mission.id);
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
