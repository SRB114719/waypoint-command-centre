import { useMemo, useState, type FormEvent } from "react";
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
import type { Dispatch, Project } from "../lib/api";
import { formatShortTimestamp } from "../lib/format";

const CHANNELS = ["tactical", "briefing", "ops", "alerts", "links"];

export function CommunicationsArrayView() {
  const {
    projects,
    dispatches,
    dispatchesLoading,
    refreshDispatches,
    createDispatch,
    updateDispatch,
    deleteDispatch,
  } = useWorkspace();

  const [pinnedOnly, setPinnedOnly] = useState(false);
  const [projectFilter, setProjectFilter] = useState<string>("");

  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [channel, setChannel] = useState("tactical");
  const [projectId, setProjectId] = useState("");
  const [pinned, setPinned] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const [editingId, setEditingId] = useState<number | null>(null);
  const [editTitle, setEditTitle] = useState("");
  const [editBody, setEditBody] = useState("");
  const [editChannel, setEditChannel] = useState("tactical");
  const [editProjectId, setEditProjectId] = useState("");
  const [saving, setSaving] = useState(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState<number | null>(null);

  const projectById = useMemo(() => {
    const map = new Map<number, Project>();
    projects.forEach((p) => map.set(p.id, p));
    return map;
  }, [projects]);

  const pinnedCount = dispatches.filter((d) => d.pinned).length;

  const applyFilters = async (nextPinned: boolean, nextProject: string) => {
    setPinnedOnly(nextPinned);
    setProjectFilter(nextProject);
    await refreshDispatches({
      pinned: nextPinned ? true : undefined,
      projectId: nextProject ? Number.parseInt(nextProject, 10) : null,
    });
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const trimmedTitle = title.trim();
    const trimmedChannel = channel.trim();
    if (!trimmedTitle) {
      setFormError("Transmission title is required.");
      return;
    }
    if (!trimmedChannel) {
      setFormError("Channel is required.");
      return;
    }
    setSubmitting(true);
    setFormError(null);
    try {
      await createDispatch({
        title: trimmedTitle,
        body,
        channel: trimmedChannel,
        project_id: projectId ? Number.parseInt(projectId, 10) : null,
        pinned,
      });
      setTitle("");
      setBody("");
      setPinned(false);
    } catch (err) {
      setFormError(
        err instanceof Error ? err.message : "Failed to log transmission.",
      );
    } finally {
      setSubmitting(false);
    }
  };

  const startEdit = (item: Dispatch) => {
    setConfirmDeleteId(null);
    setEditingId(item.id);
    setEditTitle(item.title);
    setEditBody(item.body);
    setEditChannel(item.channel);
    setEditProjectId(item.project_id !== null ? String(item.project_id) : "");
  };

  const handleSaveEdit = async (id: number) => {
    if (!editTitle.trim() || !editChannel.trim()) return;
    setSaving(true);
    try {
      await updateDispatch(id, {
        title: editTitle.trim(),
        body: editBody,
        channel: editChannel.trim(),
        project_id: editProjectId ? Number.parseInt(editProjectId, 10) : null,
      });
      setEditingId(null);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-5">
      <ReticlePanel variant="holographic" accent="cyan" className="p-5 sm:p-6">
        <AsciiHeaderStrip
          code="SEC-06"
          label="COMMUNICATIONS ARRAY"
          status={`${pinnedCount} PINNED // ${dispatches.length} LOCAL`}
          accent="cyan"
          className="mb-3"
        />
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h2 className="font-display text-2xl font-semibold text-primary">
              Communications Array
            </h2>
            <p className="mt-1 max-w-2xl text-sm text-muted">
              Local tactical transmission log and pinboard stored in SQLite/PostgreSQL.
              External GitHub sync remains deferred to post-Phase-7.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => {
                void applyFilters(false, projectFilter);
              }}
              className={`cmd-btn ${!pinnedOnly ? "cmd-btn-cyan" : "cmd-btn-ghost"}`}
            >
              All
            </button>
            <button
              type="button"
              onClick={() => {
                void applyFilters(true, projectFilter);
              }}
              className={`cmd-btn ${pinnedOnly ? "cmd-btn-cyan" : "cmd-btn-ghost"}`}
            >
              Pinned
            </button>
            <select
              aria-label="Filter transmissions by planet"
              value={projectFilter}
              onChange={(e) => {
                void applyFilters(pinnedOnly, e.target.value);
              }}
              className="cmd-input w-40 py-1.5 text-xs"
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
              disabled={dispatchesLoading}
              onClick={() => {
                void applyFilters(pinnedOnly, projectFilter);
              }}
              className="cmd-btn cmd-btn-ghost"
            >
              <RefreshIcon className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </ReticlePanel>

      <div className="grid gap-5 lg:grid-cols-12">
        <ReticlePanel
          variant="telemetry"
          accent="violet"
          className="p-5 lg:col-span-5"
        >
          <div className="mb-3 border-b border-hairline pb-2 font-mono-tabular text-[10px] uppercase tracking-[0.16em] text-lavender">
            Log Transmission // Local
          </div>
          <form onSubmit={handleSubmit} className="space-y-3" noValidate>
            <input
              type="text"
              aria-label="Transmission title"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Directive or pinned reference title"
              maxLength={200}
              className="cmd-input"
            />
            <textarea
              aria-label="Transmission body"
              value={body}
              onChange={(e) => setBody(e.target.value)}
              placeholder="Operational notes, local links, reminders..."
              rows={4}
              className="cmd-input resize-y font-sans"
            />
            <div className="grid grid-cols-2 gap-2.5">
              <input
                type="text"
                list="dispatch-channels"
                aria-label="Channel"
                value={channel}
                onChange={(e) => setChannel(e.target.value)}
                maxLength={64}
                className="cmd-input font-mono-tabular text-xs"
              />
              <datalist id="dispatch-channels">
                {CHANNELS.map((c) => (
                  <option key={c} value={c} />
                ))}
              </datalist>
              <select
                aria-label="Transmission planet"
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
            <label className="flex cursor-pointer items-center gap-2 font-mono-tabular text-[11px] text-muted">
              <input
                type="checkbox"
                checked={pinned}
                onChange={(e) => setPinned(e.target.checked)}
                className="accent-cyan"
              />
              <span>Pin to top of array</span>
            </label>
            {formError && (
              <p role="alert" className="font-mono-tabular text-[11px] text-lavender">
                {formError}
              </p>
            )}
            <button
              type="submit"
              disabled={submitting}
              className="cmd-btn cmd-btn-primary w-full py-2"
            >
              <PlusIcon className="h-3.5 w-3.5" />
              <span>{submitting ? "Transmitting..." : "Log Dispatch"}</span>
            </button>
          </form>
        </ReticlePanel>

        <ReticlePanel variant="telemetry" className="p-5 lg:col-span-7">
          <div className="mb-3 flex items-center justify-between border-b border-hairline pb-2 font-mono-tabular text-[10px] uppercase tracking-[0.16em] text-muted">
            <span>Transmission Pinboard</span>
            <span className="text-cyan">{dispatches.length} RECORDED</span>
          </div>

          {dispatches.length === 0 ? (
            <p className="py-10 text-center font-mono-tabular text-xs text-muted">
              {dispatchesLoading
                ? "Listening on local relay..."
                : "No transmissions recorded."}
            </p>
          ) : (
            <ul className="space-y-3">
              {dispatches.map((item) => {
                const proj =
                  item.project_id !== null ? projectById.get(item.project_id) : undefined;
                const isEditing = editingId === item.id;
                const isConfirming = confirmDeleteId === item.id;

                if (isEditing) {
                  return (
                    <li
                      key={item.id}
                      className="space-y-2.5 rounded-[3px] border border-cyan/45 bg-navy/85 p-3.5"
                    >
                      <input
                        type="text"
                        aria-label="Edit dispatch title"
                        value={editTitle}
                        onChange={(e) => setEditTitle(e.target.value)}
                        className="cmd-input"
                      />
                      <textarea
                        aria-label="Edit dispatch body"
                        value={editBody}
                        onChange={(e) => setEditBody(e.target.value)}
                        rows={3}
                        className="cmd-input resize-y font-sans"
                      />
                      <div className="grid grid-cols-2 gap-2.5">
                        <input
                          type="text"
                          list="dispatch-channels"
                          value={editChannel}
                          onChange={(e) => setEditChannel(e.target.value)}
                          className="cmd-input font-mono-tabular text-xs"
                        />
                        <select
                          value={editProjectId}
                          onChange={(e) => setEditProjectId(e.target.value)}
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
                      <div className="flex justify-end gap-2">
                        <button
                          type="button"
                          onClick={() => setEditingId(null)}
                          className="cmd-btn cmd-btn-ghost"
                        >
                          Cancel
                        </button>
                        <button
                          type="button"
                          disabled={saving}
                          onClick={() => {
                            void handleSaveEdit(item.id);
                          }}
                          className="cmd-btn cmd-btn-cyan"
                        >
                          <CheckIcon className="h-3.5 w-3.5" />
                          <span>{saving ? "Saving..." : "Save"}</span>
                        </button>
                      </div>
                    </li>
                  );
                }

                return (
                  <li
                    key={item.id}
                    className={`rounded-[3px] border border-hairline border-l-2 bg-navy/65 p-4 ${
                      item.pinned ? "border-l-cyan" : "border-l-violet/50"
                    }`}
                  >
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div className="min-w-0 flex-1 space-y-1">
                        <div className="flex flex-wrap items-center gap-2 font-mono-tabular text-[9px] uppercase tracking-[0.12em]">
                          <span className="text-muted">
                            TX-{String(item.id).padStart(3, "0")}
                          </span>
                          <span className="rounded-[2px] border border-hairline bg-panel px-1.5 py-0.5 text-cyan">
                            {item.channel}
                          </span>
                          {item.pinned && (
                            <span className="rounded-[2px] border border-cyan/40 bg-cyan/10 px-1.5 py-0.5 text-cyan">
                              Pinned
                            </span>
                          )}
                          {proj && (
                            <span className="text-lavender">{proj.name}</span>
                          )}
                        </div>
                        <h3 className="font-display text-base font-semibold text-primary">
                          {item.title}
                        </h3>
                        {item.body && (
                          <p className="whitespace-pre-wrap text-xs leading-relaxed text-muted">
                            {item.body}
                          </p>
                        )}
                      </div>
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => {
                            void updateDispatch(item.id, { pinned: !item.pinned });
                          }}
                          className={`cmd-btn ${item.pinned ? "cmd-btn-cyan" : "cmd-btn-ghost"}`}
                        >
                          {item.pinned ? "Unpin" : "Pin"}
                        </button>
                        <button
                          type="button"
                          aria-label={`Edit TX-${String(item.id).padStart(3, "0")}`}
                          onClick={() => startEdit(item)}
                          className="cmd-btn cmd-btn-ghost px-2"
                        >
                          <EditIcon className="h-3.5 w-3.5" />
                        </button>
                        {isConfirming ? (
                          <>
                            <button
                              type="button"
                              onClick={() => {
                                void deleteDispatch(item.id).then(() =>
                                  setConfirmDeleteId(null),
                                );
                              }}
                              className="cmd-btn border-lavender/55 bg-lavender/15 text-lavender"
                            >
                              Confirm
                            </button>
                            <button
                              type="button"
                              aria-label="Cancel delete dispatch"
                              onClick={() => setConfirmDeleteId(null)}
                              className="cmd-btn cmd-btn-ghost px-2"
                            >
                              <CloseIcon className="h-3.5 w-3.5" />
                            </button>
                          </>
                        ) : (
                          <button
                            type="button"
                            aria-label={`Delete TX-${String(item.id).padStart(3, "0")}`}
                            onClick={() => setConfirmDeleteId(item.id)}
                            className="cmd-btn cmd-btn-ghost px-2 hover:border-lavender/50 hover:text-lavender"
                          >
                            <TrashIcon className="h-3.5 w-3.5" />
                          </button>
                        )}
                      </div>
                    </div>
                    <div className="mt-2.5 font-mono-tabular text-[10px] text-muted">
                      UPDATED {formatShortTimestamp(item.updated_at)}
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
