import { useState, type FormEvent } from "react";
import { CheckIcon, PlusIcon, RefreshIcon } from "../components/Icons";
import { ReticlePanel } from "../components/ReticlePanel";
import type {
  Mission,
  MissionCreatePayload,
  MissionPriority,
  Project,
} from "../lib/api";
import {
  formatMissionCode,
  formatShortTimestamp,
  getPriorityBadgeClass,
  getStatusBadgeClass,
} from "../lib/format";

const CATEGORY_SUGGESTIONS = [
  "engineering",
  "reliability",
  "systems",
  "research",
  "documentation",
];

interface MissionsViewProps {
  projects: Project[];
  missions: Mission[];
  loading: boolean;
  statusFilter: string;
  projectFilter: number | null;
  completingId: number | null;
  feedbackByMission: Record<number, { alreadyAwarded: boolean; xpDelta: number }>;
  onStatusFilterChange: (status: string) => void;
  onProjectFilterChange: (projectId: number | null) => void;
  onRefresh: () => void;
  onCreateMission: (payload: MissionCreatePayload) => Promise<void>;
  onCompleteMission: (missionId: number) => Promise<void>;
}

export function MissionsView({
  projects,
  missions,
  loading,
  statusFilter,
  projectFilter,
  completingId,
  feedbackByMission,
  onStatusFilterChange,
  onProjectFilterChange,
  onRefresh,
  onCreateMission,
  onCompleteMission,
}: MissionsViewProps) {
  const [title, setTitle] = useState("");
  const [category, setCategory] = useState("engineering");
  const [priority, setPriority] = useState<MissionPriority>("medium");
  const [xpReward, setXpReward] = useState("50");
  const [projectId, setProjectId] = useState<string>(
    projectFilter !== null ? String(projectFilter) : "",
  );
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [formNotice, setFormNotice] = useState<string | null>(null);

  const projectById = new Map<number, Project>();
  projects.forEach((p) => projectById.set(p.id, p));

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const trimmedTitle = title.trim();
    const trimmedCategory = category.trim();

    if (!trimmedTitle) {
      setFormError("Mission title is required.");
      return;
    }
    if (!trimmedCategory) {
      setFormError("Category is required.");
      return;
    }

    const parsedXp = Number.parseInt(xpReward, 10);
    if (!Number.isFinite(parsedXp) || parsedXp < 1 || parsedXp > 5000) {
      setFormError("XP reward must be an integer between 1 and 5000.");
      return;
    }

    setSubmitting(true);
    setFormError(null);
    setFormNotice(null);
    try {
      await onCreateMission({
        title: trimmedTitle,
        category: trimmedCategory,
        priority,
        xp_reward: parsedXp,
        project_id: projectId ? Number.parseInt(projectId, 10) : null,
      });
      setTitle("");
      setFormNotice(`Mission logged: "${trimmedTitle}" (+${parsedXp} XP)`);
    } catch (err) {
      setFormError(err instanceof Error ? err.message : "Unable to create mission.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-5">
      <ReticlePanel className="p-5">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2 border-b border-hairline pb-3">
          <div>
            <div className="font-mono-tabular text-[10px] uppercase tracking-[0.16em] text-cyan">
              Sector 02 // Mission Dispatch
            </div>
            <h2 className="font-display mt-0.5 text-xl font-semibold text-primary">
              Create Mission
            </h2>
          </div>
          <span className="font-mono-tabular text-[10px] uppercase tracking-[0.14em] text-muted">
            POST /API/V1/MISSIONS
          </span>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4" noValidate>
          <div className="grid gap-3 md:grid-cols-12">
            <div className="md:col-span-5">
              <label
                htmlFor="mission-title"
                className="font-mono-tabular mb-1 block text-[10px] uppercase tracking-[0.14em] text-muted"
              >
                Title
              </label>
              <input
                id="mission-title"
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Audit transaction retry boundaries"
                maxLength={200}
                className="cmd-input"
              />
            </div>

            <div className="md:col-span-3">
              <label
                htmlFor="mission-category"
                className="font-mono-tabular mb-1 block text-[10px] uppercase tracking-[0.14em] text-muted"
              >
                Category
              </label>
              <input
                id="mission-category"
                type="text"
                list="mission-categories"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                maxLength={64}
                className="cmd-input"
              />
              <datalist id="mission-categories">
                {CATEGORY_SUGGESTIONS.map((item) => (
                  <option key={item} value={item} />
                ))}
              </datalist>
            </div>

            <div className="md:col-span-2">
              <label
                htmlFor="mission-priority"
                className="font-mono-tabular mb-1 block text-[10px] uppercase tracking-[0.14em] text-muted"
              >
                Priority
              </label>
              <select
                id="mission-priority"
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

            <div className="md:col-span-2">
              <label
                htmlFor="mission-xp"
                className="font-mono-tabular mb-1 block text-[10px] uppercase tracking-[0.14em] text-muted"
              >
                XP Reward
              </label>
              <input
                id="mission-xp"
                type="number"
                min={1}
                max={5000}
                value={xpReward}
                onChange={(e) => setXpReward(e.target.value)}
                className="cmd-input font-mono-tabular"
              />
            </div>
          </div>

          <div className="flex flex-wrap items-end justify-between gap-3">
            <div className="w-full sm:w-64">
              <label
                htmlFor="mission-project"
                className="font-mono-tabular mb-1 block text-[10px] uppercase tracking-[0.14em] text-muted"
              >
                Assigned Planet
              </label>
              <select
                id="mission-project"
                value={projectId}
                onChange={(e) => setProjectId(e.target.value)}
                className="cmd-input"
              >
                <option value="">Unassigned</option>
                {projects.map((p) => (
                  <option key={p.id} value={String(p.id)}>
                    {p.name} — {p.subtitle}
                  </option>
                ))}
              </select>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="cmd-btn cmd-btn-primary py-2"
            >
              <PlusIcon className="h-3.5 w-3.5" />
              <span>{submitting ? "Creating..." : "Create Mission"}</span>
            </button>
          </div>

          {formError && (
            <p role="alert" className="font-mono-tabular text-[11px] text-lavender">
              {formError}
            </p>
          )}
          {formNotice && (
            <p className="font-mono-tabular text-[11px] text-cyan">{formNotice}</p>
          )}
        </form>
      </ReticlePanel>

      <ReticlePanel className="overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-hairline px-5 py-3.5">
          <div className="flex flex-wrap items-center gap-2">
            {(["all", "pending", "completed"] as const).map((option) => {
              const active = statusFilter === option;
              return (
                <button
                  key={option}
                  type="button"
                  onClick={() => onStatusFilterChange(option)}
                  className={`cmd-btn ${active ? "cmd-btn-cyan" : "cmd-btn-ghost"}`}
                >
                  <span>{option}</span>
                </button>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <select
              aria-label="Filter by project"
              value={projectFilter !== null ? String(projectFilter) : ""}
              onChange={(e) =>
                onProjectFilterChange(
                  e.target.value ? Number.parseInt(e.target.value, 10) : null,
                )
              }
              className="cmd-input w-44 py-1.5 text-xs"
            >
              <option value="">All Planets</option>
              {projects.map((p) => (
                <option key={p.id} value={String(p.id)}>
                  {p.name}
                </option>
              ))}
            </select>
            <button
              type="button"
              onClick={onRefresh}
              disabled={loading}
              className="cmd-btn cmd-btn-ghost"
            >
              <RefreshIcon className="h-3.5 w-3.5" />
              <span>{loading ? "..." : "Refresh"}</span>
            </button>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[680px] border-collapse text-left text-xs">
            <thead>
              <tr className="border-b border-hairline bg-navy/60 font-mono-tabular text-[10px] uppercase tracking-[0.14em] text-muted">
                <th className="px-4 py-2.5 font-medium">ID</th>
                <th className="px-4 py-2.5 font-medium">Mission</th>
                <th className="px-4 py-2.5 font-medium">Planet</th>
                <th className="px-4 py-2.5 font-medium">Priority</th>
                <th className="px-4 py-2.5 font-medium">Status</th>
                <th className="px-4 py-2.5 text-right font-medium">Reward</th>
                <th className="px-4 py-2.5 font-medium">Completed</th>
                <th className="px-4 py-2.5 text-right font-medium">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[rgba(137,146,181,0.12)]">
              {missions.length === 0 ? (
                <tr>
                  <td
                    colSpan={8}
                    className="px-4 py-8 text-center font-mono-tabular text-xs text-muted"
                  >
                    {loading
                      ? "Loading mission ledger..."
                      : "No missions match the current filters."}
                  </td>
                </tr>
              ) : (
                missions.map((mission) => {
                  const project =
                    mission.project_id !== null
                      ? projectById.get(mission.project_id)
                      : undefined;
                  const feedback = feedbackByMission[mission.id];
                  const isCompleted = mission.status === "completed";
                  const isBusy = completingId === mission.id;

                  return (
                    <tr
                      key={mission.id}
                      className="transition-colors hover:bg-navy/40"
                    >
                      <td className="font-mono-tabular whitespace-nowrap px-4 py-3 text-muted">
                        {formatMissionCode(mission.id)}
                      </td>
                      <td className="px-4 py-3">
                        <div
                          className={`text-sm font-medium ${
                            isCompleted ? "text-muted line-through" : "text-primary"
                          }`}
                        >
                          {mission.title}
                        </div>
                        <div className="mt-0.5 flex flex-wrap items-center gap-2 font-mono-tabular text-[10px] text-muted">
                          <span className="uppercase">{mission.category}</span>
                          {feedback && (
                            <span
                              className={
                                feedback.alreadyAwarded
                                  ? "text-lavender"
                                  : "text-cyan"
                              }
                            >
                              {feedback.alreadyAwarded
                                ? "already_awarded: true (+0 XP)"
                                : `already_awarded: false (+${feedback.xpDelta} XP)`}
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 font-mono-tabular text-[11px] text-lavender">
                        {project ? project.name : "—"}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3">
                        <span
                          className={`font-mono-tabular rounded-[2px] border px-1.5 py-0.5 text-[10px] uppercase tracking-[0.08em] ${getPriorityBadgeClass(mission.priority)}`}
                        >
                          {mission.priority}
                        </span>
                      </td>
                      <td className="whitespace-nowrap px-4 py-3">
                        <span
                          className={`font-mono-tabular rounded-[2px] border px-1.5 py-0.5 text-[10px] uppercase tracking-[0.08em] ${getStatusBadgeClass(mission.status)}`}
                        >
                          {mission.status}
                        </span>
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 text-right font-mono-tabular text-cyan">
                        +{mission.xp_reward} XP
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 font-mono-tabular text-[11px] text-muted">
                        {formatShortTimestamp(mission.completed_at)}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 text-right">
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
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </ReticlePanel>
    </div>
  );
}
