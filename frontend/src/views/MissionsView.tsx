import { useEffect, useState, type FormEvent } from "react";
import { useSearchParams } from "react-router-dom";
import { AsciiHeaderStrip } from "../components/AsciiHeaderStrip";
import {
  CheckIcon,
  CloseIcon,
  EditIcon,
  PlusIcon,
  RefreshIcon,
  TrashIcon,
} from "../components/Icons";
import { ReticlePanel } from "../components/ReticlePanel";
import { useWorkspace } from "../contexts/WorkspaceContext";
import type { Mission, MissionPriority, Project } from "../lib/api";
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

interface EditDraft {
  title: string;
  category: string;
  priority: MissionPriority;
  xpReward: string;
  projectId: string;
}

export function MissionsView() {
  const [searchParams, setSearchParams] = useSearchParams();
  const {
    projects,
    filteredMissions: missions,
    allMissions,
    loading: workspaceLoading,
    filteredLoading,
    globalError,
    missionsStatusFilter: statusFilter,
    missionsProjectFilter: projectFilter,
    completingId,
    deletingId,
    feedbackByMission,
    setMissionsStatusFilter,
    setMissionsProjectFilter,
    refreshAll,
    createMission,
    updateMission,
    deleteMission,
    completeMission,
  } = useWorkspace();

  const loading = filteredLoading || workspaceLoading;

  const [title, setTitle] = useState("");
  const [category, setCategory] = useState("engineering");
  const [priority, setPriority] = useState<MissionPriority>("medium");
  const [xpReward, setXpReward] = useState("50");
  const [projectId, setProjectId] = useState<string>("");
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [formNotice, setFormNotice] = useState<string | null>(null);

  const [editingId, setEditingId] = useState<number | null>(null);
  const [editDraft, setEditDraft] = useState<EditDraft | null>(null);
  const [editSaving, setEditSaving] = useState(false);
  const [editError, setEditError] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<number | null>(null);

  const projectParam = searchParams.get("project");
  useEffect(() => {
    if (!projectParam || projects.length === 0) return;
    const match = projects.find(
      (p) => p.slug === projectParam || String(p.id) === projectParam,
    );
    if (match) {
      setMissionsProjectFilter(match.id);
      setProjectId(String(match.id));
    }
  }, [projectParam, projects, setMissionsProjectFilter]);

  const projectById = new Map<number, Project>();
  projects.forEach((p) => projectById.set(p.id, p));

  const projectCounts = new Map<number, { completed: number; total: number }>();
  for (const item of allMissions) {
    if (item.project_id === null) continue;
    const entry = projectCounts.get(item.project_id) ?? { completed: 0, total: 0 };
    entry.total += 1;
    if (item.status === "completed") entry.completed += 1;
    projectCounts.set(item.project_id, entry);
  }

  const handleProjectFilterSelect = (nextId: number | null) => {
    setMissionsProjectFilter(nextId);
    const nextParams = new URLSearchParams(searchParams);
    if (nextId === null) {
      nextParams.delete("project");
    } else {
      const target = projectById.get(nextId);
      nextParams.set("project", target ? target.slug : String(nextId));
    }
    setSearchParams(nextParams, { replace: true });
  };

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
      await createMission({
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

  const startEditing = (mission: Mission) => {
    setConfirmDeleteId(null);
    setEditError(null);
    setEditingId(mission.id);
    setEditDraft({
      title: mission.title,
      category: mission.category,
      priority: mission.priority as MissionPriority,
      xpReward: String(mission.xp_reward),
      projectId: mission.project_id !== null ? String(mission.project_id) : "",
    });
  };

  const cancelEditing = () => {
    setEditingId(null);
    setEditDraft(null);
    setEditError(null);
  };

  const handleSaveEdit = async (missionId: number) => {
    if (!editDraft) return;
    const trimmedTitle = editDraft.title.trim();
    const trimmedCategory = editDraft.category.trim();
    if (!trimmedTitle) {
      setEditError("Title cannot be empty.");
      return;
    }
    if (!trimmedCategory) {
      setEditError("Category cannot be empty.");
      return;
    }

    const parsedXp = Number.parseInt(editDraft.xpReward, 10);
    if (!Number.isFinite(parsedXp) || parsedXp < 1 || parsedXp > 5000) {
      setEditError("XP reward must be between 1 and 5000.");
      return;
    }

    setEditSaving(true);
    setEditError(null);
    try {
      await updateMission(missionId, {
        title: trimmedTitle,
        category: trimmedCategory,
        priority: editDraft.priority,
        xp_reward: parsedXp,
        project_id: editDraft.projectId ? Number.parseInt(editDraft.projectId, 10) : null,
      });
      cancelEditing();
    } catch (err) {
      setEditError(err instanceof Error ? err.message : "Unable to update mission.");
    } finally {
      setEditSaving(false);
    }
  };

  const handleConfirmDelete = async (missionId: number) => {
    await deleteMission(missionId);
    setConfirmDeleteId(null);
    if (editingId === missionId) {
      cancelEditing();
    }
  };

  return (
    <div className="space-y-6">
      <ReticlePanel variant="holographic" className="p-5 sm:p-6">
        <AsciiHeaderStrip
          code="SEC-02"
          label="MISSION DISPATCH"
          status="LIVE LEDGER"
          className="mb-3"
        />
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2 border-b border-hairline pb-3">
          <h2 className="font-display text-xl font-semibold text-primary">
            Mission Control
          </h2>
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

      {globalError && (
        <div
          role="alert"
          className="rounded-[4px] border border-lavender/50 bg-lavender/10 px-4 py-2.5 font-mono-tabular text-xs text-lavender"
        >
          TELEMETRY ERROR: {globalError}
        </div>
      )}

      <ReticlePanel className="overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-hairline px-5 py-3.5">
          <div className="flex flex-wrap items-center gap-2">
            {(["all", "pending", "completed"] as const).map((option) => {
              const active = statusFilter === option;
              return (
                <button
                  key={option}
                  type="button"
                  onClick={() => setMissionsStatusFilter(option)}
                  className={`cmd-btn ${active ? "cmd-btn-cyan" : "cmd-btn-ghost"}`}
                >
                  <span>{option}</span>
                </button>
              );
            })}
            <span className="ml-1 font-mono-tabular text-[10px] uppercase tracking-[0.12em] text-muted">
              {missions.length}/{allMissions.length}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <select
              aria-label="Filter by project"
              value={projectFilter !== null ? String(projectFilter) : ""}
              onChange={(e) =>
                handleProjectFilterSelect(
                  e.target.value ? Number.parseInt(e.target.value, 10) : null,
                )
              }
              className="cmd-input w-48 py-1.5 text-xs"
            >
              <option value="">All Planets ({allMissions.length})</option>
              {projects.map((p) => {
                const counts = projectCounts.get(p.id) ?? { completed: 0, total: 0 };
                return (
                  <option key={p.id} value={String(p.id)}>
                    {p.name} ({counts.completed}/{counts.total})
                  </option>
                );
              })}
            </select>
            <button
              type="button"
              onClick={refreshAll}
              disabled={loading}
              className="cmd-btn cmd-btn-ghost"
            >
              <RefreshIcon className="h-3.5 w-3.5" />
              <span>{loading ? "..." : "Refresh"}</span>
            </button>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[780px] border-collapse text-left text-xs">
            <thead>
              <tr className="border-b border-hairline bg-navy/60 font-mono-tabular text-[10px] uppercase tracking-[0.14em] text-muted">
                <th className="px-4 py-2.5 font-medium">ID</th>
                <th className="px-4 py-2.5 font-medium">Mission</th>
                <th className="px-4 py-2.5 font-medium">Planet</th>
                <th className="px-4 py-2.5 font-medium">Priority</th>
                <th className="px-4 py-2.5 font-medium">Status</th>
                <th className="px-4 py-2.5 text-right font-medium">Reward</th>
                <th className="px-4 py-2.5 font-medium">Completed</th>
                <th className="px-4 py-2.5 text-right font-medium">Actions</th>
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
                  const isDeleting = deletingId === mission.id;
                  const isEditing = editingId === mission.id && editDraft !== null;
                  const isConfirmingDelete = confirmDeleteId === mission.id;

                  if (isEditing && editDraft) {
                    return (
                      <tr
                        key={mission.id}
                        className="border-l-2 border-l-cyan bg-navy/60"
                      >
                        <td className="px-4 py-3 font-mono-tabular text-cyan">
                          {formatMissionCode(mission.id)}
                        </td>
                        <td colSpan={7} className="px-4 py-3">
                          <div className="space-y-3">
                            <div className="grid gap-2.5 sm:grid-cols-12">
                              <input
                                type="text"
                                aria-label="Edit mission title"
                                value={editDraft.title}
                                onChange={(e) =>
                                  setEditDraft({ ...editDraft, title: e.target.value })
                                }
                                maxLength={200}
                                className="cmd-input sm:col-span-4"
                              />
                              <input
                                type="text"
                                aria-label="Edit mission category"
                                list="mission-categories"
                                value={editDraft.category}
                                onChange={(e) =>
                                  setEditDraft({ ...editDraft, category: e.target.value })
                                }
                                maxLength={64}
                                className="cmd-input sm:col-span-2"
                              />
                              <select
                                aria-label="Edit mission planet"
                                value={editDraft.projectId}
                                onChange={(e) =>
                                  setEditDraft({ ...editDraft, projectId: e.target.value })
                                }
                                className="cmd-input sm:col-span-2"
                              >
                                <option value="">Unassigned</option>
                                {projects.map((p) => (
                                  <option key={p.id} value={String(p.id)}>
                                    {p.name}
                                  </option>
                                ))}
                              </select>
                              <select
                                aria-label="Edit mission priority"
                                value={editDraft.priority}
                                onChange={(e) =>
                                  setEditDraft({
                                    ...editDraft,
                                    priority: e.target.value as MissionPriority,
                                  })
                                }
                                className="cmd-input sm:col-span-2"
                              >
                                <option value="low">Low</option>
                                <option value="medium">Medium</option>
                                <option value="high">High</option>
                                <option value="critical">Critical</option>
                              </select>
                              <input
                                type="number"
                                aria-label="Edit mission XP reward"
                                min={1}
                                max={5000}
                                value={editDraft.xpReward}
                                onChange={(e) =>
                                  setEditDraft({ ...editDraft, xpReward: e.target.value })
                                }
                                className="cmd-input font-mono-tabular sm:col-span-2"
                              />
                            </div>
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <div>
                                {editError && (
                                  <span
                                    role="alert"
                                    className="font-mono-tabular text-[11px] text-lavender"
                                  >
                                    {editError}
                                  </span>
                                )}
                              </div>
                              <div className="flex items-center gap-2">
                                <button
                                  type="button"
                                  disabled={editSaving}
                                  onClick={cancelEditing}
                                  className="cmd-btn cmd-btn-ghost"
                                >
                                  <CloseIcon className="h-3.5 w-3.5" />
                                  <span>Cancel</span>
                                </button>
                                <button
                                  type="button"
                                  disabled={editSaving}
                                  onClick={() => {
                                    void handleSaveEdit(mission.id);
                                  }}
                                  className="cmd-btn cmd-btn-cyan"
                                >
                                  <CheckIcon className="h-3.5 w-3.5" />
                                  <span>{editSaving ? "Saving..." : "Save"}</span>
                                </button>
                              </div>
                            </div>
                          </div>
                        </td>
                      </tr>
                    );
                  }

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
                        <div className="mt-1 flex flex-wrap items-center gap-2 font-mono-tabular text-[10px]">
                          <span className="uppercase text-muted">{mission.category}</span>
                          {feedback ? (
                            <span
                              className={`rounded-[2px] border px-1.5 py-0.5 ${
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
                            <span className="rounded-[2px] border border-hairline bg-navy px-1.5 py-0.5 text-[9px] uppercase tracking-[0.08em] text-muted">
                              XP Locked
                            </span>
                          ) : null}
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
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            disabled={isBusy || isDeleting}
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

                          <button
                            type="button"
                            disabled={isBusy || isDeleting}
                            aria-label={`Edit ${formatMissionCode(mission.id)}`}
                            title="Edit mission"
                            onClick={() => startEditing(mission)}
                            className="cmd-btn cmd-btn-ghost px-2"
                          >
                            <EditIcon className="h-3.5 w-3.5" />
                          </button>

                          {isConfirmingDelete ? (
                            <>
                              <button
                                type="button"
                                disabled={isDeleting}
                                onClick={() => {
                                  void handleConfirmDelete(mission.id);
                                }}
                                className="cmd-btn border-lavender/55 bg-lavender/15 text-lavender hover:bg-lavender/25"
                              >
                                {isDeleting ? "..." : "Confirm"}
                              </button>
                              <button
                                type="button"
                                disabled={isDeleting}
                                aria-label="Cancel delete"
                                onClick={() => setConfirmDeleteId(null)}
                                className="cmd-btn cmd-btn-ghost px-2"
                              >
                                <CloseIcon className="h-3.5 w-3.5" />
                              </button>
                            </>
                          ) : (
                            <button
                              type="button"
                              disabled={isBusy || isDeleting}
                              aria-label={`Delete ${formatMissionCode(mission.id)}`}
                              title="Delete mission"
                              onClick={() => {
                                cancelEditing();
                                setConfirmDeleteId(mission.id);
                              }}
                              className="cmd-btn cmd-btn-ghost px-2 hover:border-lavender/50 hover:text-lavender"
                            >
                              <TrashIcon className="h-3.5 w-3.5" />
                            </button>
                          )}
                        </div>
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
