import { useEffect, useMemo, useState, type FormEvent } from "react";
import { AsciiHeaderStrip } from "../components/AsciiHeaderStrip";
import {
  CheckIcon,
  CloseIcon,
  EditIcon,
  PlusIcon,
  RefreshIcon,
  SearchIcon,
  TrashIcon,
} from "../components/Icons";
import { ReticlePanel } from "../components/ReticlePanel";
import { useWorkspace } from "../contexts/WorkspaceContext";
import type { Note, Project } from "../lib/api";
import { formatShortTimestamp } from "../lib/format";

function parseTagInput(raw: string): string[] {
  return raw
    .split(",")
    .map((item) => item.trim().toLowerCase())
    .filter(Boolean);
}

export function ResearchLabView() {
  const {
    projects,
    notes,
    notesLoading,
    refreshNotes,
    createNote,
    updateNote,
    deleteNote,
  } = useWorkspace();

  const [query, setQuery] = useState("");
  const [projectFilter, setProjectFilter] = useState<string>("");
  const [tagFilter, setTagFilter] = useState<string>("");
  const [selectedId, setSelectedId] = useState<number | null>(null);

  const [newTitle, setNewTitle] = useState("");
  const [newBody, setNewBody] = useState("");
  const [newTags, setNewTags] = useState("");
  const [newProjectId, setNewProjectId] = useState("");
  const [creating, setCreating] = useState(false);
  const [createError, setCreateError] = useState<string | null>(null);

  const [isEditing, setIsEditing] = useState(false);
  const [editTitle, setEditTitle] = useState("");
  const [editBody, setEditBody] = useState("");
  const [editTags, setEditTags] = useState("");
  const [editProjectId, setEditProjectId] = useState("");
  const [saving, setSaving] = useState(false);
  const [editError, setEditError] = useState<string | null>(null);
  const [confirmDelete, setConfirmDelete] = useState(false);

  const projectById = useMemo(() => {
    const map = new Map<number, Project>();
    projects.forEach((p) => map.set(p.id, p));
    return map;
  }, [projects]);

  const allTags = useMemo(() => {
    const set = new Set<string>();
    notes.forEach((note) => note.tags_json.forEach((t) => set.add(t)));
    return Array.from(set).sort();
  }, [notes]);

  const selectedNote: Note | null = useMemo(() => {
    if (selectedId === null) return notes[0] ?? null;
    return notes.find((n) => n.id === selectedId) ?? notes[0] ?? null;
  }, [notes, selectedId]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      void refreshNotes({
        q: query || undefined,
        projectId: projectFilter ? Number.parseInt(projectFilter, 10) : null,
        tag: tagFilter || undefined,
      });
    }, 180);
    return () => window.clearTimeout(timer);
  }, [query, projectFilter, tagFilter, refreshNotes]);

  const handleCreate = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const trimmed = newTitle.trim();
    if (!trimmed) {
      setCreateError("Note title is required.");
      return;
    }
    setCreating(true);
    setCreateError(null);
    try {
      const created = await createNote({
        title: trimmed,
        body: newBody,
        project_id: newProjectId ? Number.parseInt(newProjectId, 10) : null,
        tags_json: parseTagInput(newTags),
      });
      setNewTitle("");
      setNewBody("");
      setNewTags("");
      setSelectedId(created.id);
      setIsEditing(false);
    } catch (err) {
      setCreateError(err instanceof Error ? err.message : "Failed to save note.");
    } finally {
      setCreating(false);
    }
  };

  const beginEdit = (note: Note) => {
    setConfirmDelete(false);
    setEditError(null);
    setEditTitle(note.title);
    setEditBody(note.body);
    setEditTags(note.tags_json.join(", "));
    setEditProjectId(note.project_id !== null ? String(note.project_id) : "");
    setIsEditing(true);
  };

  const handleSaveEdit = async () => {
    if (!selectedNote) return;
    const trimmed = editTitle.trim();
    if (!trimmed) {
      setEditError("Title cannot be empty.");
      return;
    }
    setSaving(true);
    setEditError(null);
    try {
      await updateNote(selectedNote.id, {
        title: trimmed,
        body: editBody,
        project_id: editProjectId ? Number.parseInt(editProjectId, 10) : null,
        tags_json: parseTagInput(editTags),
      });
      setIsEditing(false);
    } catch (err) {
      setEditError(err instanceof Error ? err.message : "Failed to update note.");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!selectedNote) return;
    await deleteNote(selectedNote.id);
    setConfirmDelete(false);
    setIsEditing(false);
    setSelectedId(null);
  };

  return (
    <div className="space-y-5">
      <ReticlePanel variant="holographic" accent="lavender" className="p-5 sm:p-6">
        <AsciiHeaderStrip
          code="SEC-04"
          label="RESEARCH LAB // ARCHIVE"
          status={`${notes.length} ENTRIES`}
          accent="lavender"
          className="mb-3"
        />
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h2 className="font-display text-2xl font-semibold text-primary">
              Research Lab
            </h2>
            <p className="mt-1 max-w-2xl text-sm text-muted">
              Engineering dossier and technical notes archive persisted in SQLite/PostgreSQL
              with project links, tags, and instant search.
            </p>
          </div>
          <button
            type="button"
            disabled={notesLoading}
            onClick={() => {
              void refreshNotes({
                q: query || undefined,
                projectId: projectFilter ? Number.parseInt(projectFilter, 10) : null,
                tag: tagFilter || undefined,
              });
            }}
            className="cmd-btn cmd-btn-ghost"
          >
            <RefreshIcon className="h-3.5 w-3.5" />
            <span>{notesLoading ? "Syncing" : "Refresh"}</span>
          </button>
        </div>

        <div className="mt-4 grid gap-3 border-t border-hairline pt-4 sm:grid-cols-12">
          <div className="relative sm:col-span-6">
            <SearchIcon className="pointer-events-none absolute left-2.5 top-2.5 h-3.5 w-3.5 text-muted" />
            <input
              type="text"
              aria-label="Search research notes"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search titles and bodies..."
              className="cmd-input pl-8"
            />
          </div>
          <select
            aria-label="Filter notes by planet"
            value={projectFilter}
            onChange={(e) => setProjectFilter(e.target.value)}
            className="cmd-input sm:col-span-3"
          >
            <option value="">All Planets</option>
            {projects.map((p) => (
              <option key={p.id} value={String(p.id)}>
                {p.name}
              </option>
            ))}
          </select>
          <input
            type="text"
            aria-label="Filter notes by tag"
            value={tagFilter}
            onChange={(e) => setTagFilter(e.target.value)}
            placeholder="Filter tag (e.g. sql)"
            className="cmd-input sm:col-span-3"
          />
        </div>

        {allTags.length > 0 && (
          <div className="mt-3 flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => setTagFilter("")}
              className={`rounded-[2px] border px-2 py-0.5 font-mono-tabular text-[10px] uppercase ${
                !tagFilter
                  ? "border-lavender/50 bg-lavender/15 text-lavender"
                  : "border-hairline bg-navy text-muted hover:text-primary"
              }`}
            >
              All Tags
            </button>
            {allTags.map((tag) => (
              <button
                key={tag}
                type="button"
                onClick={() => setTagFilter(tagFilter === tag ? "" : tag)}
                className={`rounded-[2px] border px-2 py-0.5 font-mono-tabular text-[10px] uppercase ${
                  tagFilter === tag
                    ? "border-lavender/50 bg-lavender/15 text-lavender"
                    : "border-hairline bg-navy text-muted hover:text-primary"
                }`}
              >
                #{tag}
              </button>
            ))}
          </div>
        )}
      </ReticlePanel>

      <div className="grid gap-5 lg:grid-cols-12">
        <div className="space-y-4 lg:col-span-5">
          <ReticlePanel variant="inset" accent="lavender" className="p-4">
            <div className="mb-3 flex items-center justify-between border-b border-hairline pb-2 font-mono-tabular text-[10px] uppercase tracking-[0.14em] text-muted">
              <span>Archive Index</span>
              <span className="text-lavender">{notes.length}</span>
            </div>
            {notes.length === 0 ? (
              <p className="py-6 text-center font-mono-tabular text-xs text-muted">
                {notesLoading ? "Scanning archive..." : "No research entries found."}
              </p>
            ) : (
              <ul className="space-y-2">
                {notes.map((note) => {
                  const active = selectedNote?.id === note.id;
                  const proj =
                    note.project_id !== null ? projectById.get(note.project_id) : undefined;
                  return (
                    <li key={note.id}>
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedId(note.id);
                          setIsEditing(false);
                          setConfirmDelete(false);
                        }}
                        className={`w-full rounded-[3px] border px-3 py-2.5 text-left transition-colors ${
                          active
                            ? "border-lavender/45 border-l-2 border-l-lavender bg-panel"
                            : "border-hairline bg-navy/60 hover:border-lavender/30"
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2 font-mono-tabular text-[9px] uppercase text-muted">
                          <span>ARC-{String(note.id).padStart(3, "0")}</span>
                          <span>{formatShortTimestamp(note.updated_at)}</span>
                        </div>
                        <div className="mt-1 truncate text-sm font-medium text-primary">
                          {note.title}
                        </div>
                        <div className="mt-1 flex flex-wrap items-center gap-1.5">
                          {proj && (
                            <span className="font-mono-tabular text-[9px] uppercase text-cyan">
                              {proj.name}
                            </span>
                          )}
                          {note.tags_json.slice(0, 3).map((tag) => (
                            <span
                              key={tag}
                              className="rounded-[2px] border border-hairline bg-space/70 px-1.5 py-0.5 font-mono-tabular text-[9px] uppercase text-muted"
                            >
                              #{tag}
                            </span>
                          ))}
                        </div>
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
          </ReticlePanel>

          <ReticlePanel variant="telemetry" accent="violet" className="p-4">
            <div className="mb-3 border-b border-hairline pb-2 font-mono-tabular text-[10px] uppercase tracking-[0.14em] text-lavender">
              New Archive Entry
            </div>
            <form onSubmit={handleCreate} className="space-y-3" noValidate>
              <input
                type="text"
                aria-label="New note title"
                value={newTitle}
                onChange={(e) => setNewTitle(e.target.value)}
                placeholder="Note title"
                maxLength={200}
                className="cmd-input"
              />
              <textarea
                aria-label="New note body"
                value={newBody}
                onChange={(e) => setNewBody(e.target.value)}
                placeholder="Technical findings, architecture decisions, links..."
                rows={4}
                className="cmd-input resize-y font-sans"
              />
              <div className="grid grid-cols-2 gap-2.5">
                <select
                  aria-label="New note planet"
                  value={newProjectId}
                  onChange={(e) => setNewProjectId(e.target.value)}
                  className="cmd-input"
                >
                  <option value="">Unassigned</option>
                  {projects.map((p) => (
                    <option key={p.id} value={String(p.id)}>
                      {p.name}
                    </option>
                  ))}
                </select>
                <input
                  type="text"
                  aria-label="New note tags"
                  value={newTags}
                  onChange={(e) => setNewTags(e.target.value)}
                  placeholder="tags, comma-sep"
                  className="cmd-input font-mono-tabular text-xs"
                />
              </div>
              {createError && (
                <p role="alert" className="font-mono-tabular text-[11px] text-lavender">
                  {createError}
                </p>
              )}
              <button
                type="submit"
                disabled={creating}
                className="cmd-btn cmd-btn-primary w-full py-2"
              >
                <PlusIcon className="h-3.5 w-3.5" />
                <span>{creating ? "Archiving..." : "Save Note"}</span>
              </button>
            </form>
          </ReticlePanel>
        </div>

        <div className="lg:col-span-7">
          {selectedNote ? (
            <ReticlePanel variant="telemetry" accent="lavender" className="p-5 sm:p-6">
              {isEditing ? (
                <div className="space-y-3">
                  <div className="font-mono-tabular text-[10px] uppercase tracking-[0.14em] text-lavender">
                    Editing ARC-{String(selectedNote.id).padStart(3, "0")}
                  </div>
                  <input
                    type="text"
                    aria-label="Edit note title"
                    value={editTitle}
                    onChange={(e) => setEditTitle(e.target.value)}
                    maxLength={200}
                    className="cmd-input"
                  />
                  <textarea
                    aria-label="Edit note body"
                    value={editBody}
                    onChange={(e) => setEditBody(e.target.value)}
                    rows={10}
                    className="cmd-input resize-y font-sans"
                  />
                  <div className="grid gap-3 sm:grid-cols-2">
                    <select
                      aria-label="Edit note planet"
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
                    <input
                      type="text"
                      aria-label="Edit note tags"
                      value={editTags}
                      onChange={(e) => setEditTags(e.target.value)}
                      placeholder="tags, comma-sep"
                      className="cmd-input font-mono-tabular text-xs"
                    />
                  </div>
                  {editError && (
                    <p role="alert" className="font-mono-tabular text-[11px] text-lavender">
                      {editError}
                    </p>
                  )}
                  <div className="flex items-center justify-end gap-2">
                    <button
                      type="button"
                      disabled={saving}
                      onClick={() => setIsEditing(false)}
                      className="cmd-btn cmd-btn-ghost"
                    >
                      <CloseIcon className="h-3.5 w-3.5" />
                      <span>Cancel</span>
                    </button>
                    <button
                      type="button"
                      disabled={saving}
                      onClick={() => {
                        void handleSaveEdit();
                      }}
                      className="cmd-btn cmd-btn-cyan"
                    >
                      <CheckIcon className="h-3.5 w-3.5" />
                      <span>{saving ? "Saving..." : "Save Changes"}</span>
                    </button>
                  </div>
                </div>
              ) : (
                <>
                  <div className="flex flex-wrap items-start justify-between gap-3 border-b border-hairline pb-3">
                    <div className="min-w-0 flex-1">
                      <div className="font-mono-tabular text-[10px] uppercase tracking-[0.16em] text-muted">
                        ARC-{String(selectedNote.id).padStart(3, "0")} · UPDATED{" "}
                        {formatShortTimestamp(selectedNote.updated_at)}
                      </div>
                      <h3 className="font-display mt-1 text-xl font-semibold text-primary">
                        {selectedNote.title}
                      </h3>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => beginEdit(selectedNote)}
                        className="cmd-btn cmd-btn-ghost px-2"
                        aria-label="Edit note"
                      >
                        <EditIcon className="h-3.5 w-3.5" />
                      </button>
                      {confirmDelete ? (
                        <>
                          <button
                            type="button"
                            onClick={() => {
                              void handleDelete();
                            }}
                            className="cmd-btn border-lavender/55 bg-lavender/15 text-lavender"
                          >
                            Confirm
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDelete(false)}
                            className="cmd-btn cmd-btn-ghost px-2"
                            aria-label="Cancel delete note"
                          >
                            <CloseIcon className="h-3.5 w-3.5" />
                          </button>
                        </>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setConfirmDelete(true)}
                          className="cmd-btn cmd-btn-ghost px-2 hover:border-lavender/50 hover:text-lavender"
                          aria-label="Delete note"
                        >
                          <TrashIcon className="h-3.5 w-3.5" />
                        </button>
                      )}
                    </div>
                  </div>

                  <div className="mt-3 flex flex-wrap items-center gap-2">
                    {selectedNote.project_id !== null &&
                      projectById.get(selectedNote.project_id) && (
                        <span className="rounded-[2px] border border-cyan/35 bg-cyan/10 px-2 py-0.5 font-mono-tabular text-[10px] uppercase text-cyan">
                          {projectById.get(selectedNote.project_id)?.name}
                        </span>
                      )}
                    {selectedNote.tags_json.map((tag) => (
                      <span
                        key={tag}
                        className="rounded-[2px] border border-hairline bg-navy px-2 py-0.5 font-mono-tabular text-[10px] uppercase text-lavender"
                      >
                        #{tag}
                      </span>
                    ))}
                  </div>

                  <div className="mt-5 whitespace-pre-wrap text-sm leading-relaxed text-primary/90">
                    {selectedNote.body || (
                      <span className="font-mono-tabular text-xs text-muted">
                        [Empty dossier body]
                      </span>
                    )}
                  </div>
                </>
              )}
            </ReticlePanel>
          ) : (
            <ReticlePanel variant="inset" accent="muted" className="p-8 text-center">
              <div className="font-mono-tabular text-xs text-muted">
                No dossier selected. Create a note using the New Archive Entry panel.
              </div>
            </ReticlePanel>
          )}
        </div>
      </div>
    </div>
  );
}
