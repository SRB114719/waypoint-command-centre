import { useState, type FormEvent } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { AsciiHeaderStrip } from "../components/AsciiHeaderStrip";
import { CheckIcon, PlusIcon } from "../components/Icons";
import { ReticlePanel } from "../components/ReticlePanel";
import { useSound } from "../contexts/SoundContext";
import { useWorkspace } from "../contexts/WorkspaceContext";
import type {
  Mission,
  MissionCreatePayload,
  MissionPriority,
  Project,
  ProjectStatus,
  ProjectUpdatePayload,
} from "../lib/api";
import {
  formatMissionCode,
  formatPlanetCode,
  getPriorityBadgeClass,
  getStatusBadgeClass,
} from "../lib/format";

const STATUS_OPTIONS: ProjectStatus[] = ["active", "paused", "completed", "archived"];

const ORBIT_SLOTS = [
  { cx: 150, cy: 190, r: 26 },
  { cx: 330, cy: 70, r: 26 },
  { cx: 500, cy: 200, r: 26 },
  { cx: 250, cy: 270, r: 26 },
  { cx: 420, cy: 280, r: 26 },
  { cx: 80, cy: 80, r: 26 },
];

function countsFor(missions: Mission[], projectId: number) {
  const linked = missions.filter((m) => m.project_id === projectId);
  return {
    total: linked.length,
    completed: linked.filter((m) => m.status === "completed").length,
  };
}

function PlanetInspector({
  project,
  index,
  missions,
  completingId,
  onCreateMission,
  onCompleteMission,
  onUpdateProject,
  onOpenProjectMissions,
  onClose,
}: {
  project: Project;
  index: number;
  missions: Mission[];
  completingId: number | null;
  onCreateMission: (payload: MissionCreatePayload) => Promise<void>;
  onCompleteMission: (missionId: number) => Promise<void>;
  onUpdateProject: (projectId: number, payload: ProjectUpdatePayload) => Promise<void>;
  onOpenProjectMissions: (project: Project) => void;
  onClose: () => void;
}) {
  const linked = missions.filter((m) => m.project_id === project.id);
  const counts = countsFor(missions, project.id);

  const [progress, setProgress] = useState(String(project.progress_pct));
  const [status, setStatus] = useState<ProjectStatus>(project.status as ProjectStatus);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [saveNotice, setSaveNotice] = useState<string | null>(null);

  const [title, setTitle] = useState("");
  const [priority, setPriority] = useState<MissionPriority>("medium");
  const [xpReward, setXpReward] = useState("50");
  const [adding, setAdding] = useState(false);
  const [addError, setAddError] = useState<string | null>(null);

  const handleSave = async () => {
    const parsed = Number.parseInt(progress, 10);
    if (!Number.isFinite(parsed) || parsed < 0 || parsed > 100) {
      setSaveError("Progress must be an integer between 0 and 100.");
      return;
    }
    setSaving(true);
    setSaveError(null);
    setSaveNotice(null);
    try {
      await onUpdateProject(project.id, { progress_pct: parsed, status });
      setSaveNotice("Telemetry updated.");
    } catch (err) {
      setSaveError(err instanceof Error ? err.message : "Unable to update planet.");
    } finally {
      setSaving(false);
    }
  };

  const handleAdd = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const trimmed = title.trim();
    if (!trimmed) {
      setAddError("Mission title is required.");
      return;
    }
    const parsedXp = Number.parseInt(xpReward, 10);
    if (!Number.isFinite(parsedXp) || parsedXp < 1 || parsedXp > 5000) {
      setAddError("XP reward must be between 1 and 5000.");
      return;
    }
    setAdding(true);
    setAddError(null);
    try {
      await onCreateMission({
        title: trimmed,
        project_id: project.id,
        category: "engineering",
        priority,
        xp_reward: parsedXp,
      });
      setTitle("");
    } catch (err) {
      setAddError(err instanceof Error ? err.message : "Failed to create mission.");
    } finally {
      setAdding(false);
    }
  };

  return (
    <ReticlePanel variant="telemetry" accent="lavender" className="p-5">
      <div className="flex items-start justify-between gap-3 border-b border-hairline pb-3">
        <div>
          <div className="font-mono-tabular text-[10px] uppercase tracking-[0.16em] text-cyan">
            Planet Inspector // {formatPlanetCode(index)}
          </div>
          <h3 className="font-display mt-1 text-xl font-semibold text-primary">
            {project.name}
          </h3>
          <p className="text-xs text-muted">{project.subtitle}</p>
        </div>
        <button type="button" onClick={onClose} className="cmd-btn cmd-btn-ghost">
          Close
        </button>
      </div>

      <div className="mt-4 grid grid-cols-3 gap-3">
        <div className="rounded-[3px] border border-hairline bg-navy/70 px-3 py-2">
          <div className="font-mono-tabular text-[9px] uppercase tracking-[0.14em] text-muted">
            Missions
          </div>
          <div className="font-mono-tabular mt-0.5 text-lg font-semibold text-lavender">
            {counts.completed}/{counts.total}
          </div>
        </div>
        <div className="rounded-[3px] border border-hairline bg-navy/70 px-3 py-2">
          <div className="font-mono-tabular text-[9px] uppercase tracking-[0.14em] text-muted">
            Orbit
          </div>
          <div className="font-mono-tabular mt-0.5 text-lg font-semibold text-cyan">
            {project.progress_pct}%
          </div>
        </div>
        <div className="rounded-[3px] border border-hairline bg-navy/70 px-3 py-2">
          <div className="font-mono-tabular text-[9px] uppercase tracking-[0.14em] text-muted">
            Status
          </div>
          <div className="font-mono-tabular mt-0.5 text-sm font-semibold uppercase text-primary">
            {project.status}
          </div>
        </div>
      </div>

      <div className="mt-5 space-y-3 border-t border-hairline pt-4">
        <div className="font-mono-tabular text-[10px] uppercase tracking-[0.16em] text-muted">
          Update Telemetry // PATCH /projects/{project.id}
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label
              htmlFor={`planet-progress-${project.id}`}
              className="font-mono-tabular mb-1 block text-[10px] uppercase tracking-[0.14em] text-muted"
            >
              Progress %
            </label>
            <input
              id={`planet-progress-${project.id}`}
              type="number"
              min={0}
              max={100}
              value={progress}
              onChange={(e) => setProgress(e.target.value)}
              className="cmd-input font-mono-tabular"
            />
          </div>
          <div>
            <label
              htmlFor={`planet-status-${project.id}`}
              className="font-mono-tabular mb-1 block text-[10px] uppercase tracking-[0.14em] text-muted"
            >
              Status
            </label>
            <select
              id={`planet-status-${project.id}`}
              value={status}
              onChange={(e) => setStatus(e.target.value as ProjectStatus)}
              className="cmd-input"
            >
              {STATUS_OPTIONS.map((option) => (
                <option key={option} value={option}>
                  {option}
                </option>
              ))}
            </select>
          </div>
        </div>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span
            role={saveError ? "alert" : undefined}
            className={`font-mono-tabular text-[11px] ${saveError ? "text-lavender" : "text-cyan"}`}
          >
            {saveError ?? saveNotice}
          </span>
          <button
            type="button"
            disabled={saving}
            onClick={() => {
              void handleSave();
            }}
            className="cmd-btn cmd-btn-primary"
          >
            <CheckIcon className="h-3.5 w-3.5" />
            <span>{saving ? "Saving..." : "Apply"}</span>
          </button>
        </div>
      </div>

      <div className="mt-5 border-t border-hairline pt-4">
        <div className="mb-2 flex items-center justify-between">
          <div className="font-mono-tabular text-[10px] uppercase tracking-[0.16em] text-muted">
            Assigned Missions
          </div>
          <button
            type="button"
            onClick={() => onOpenProjectMissions(project)}
            className="font-mono-tabular text-[10px] uppercase tracking-[0.12em] text-cyan hover:text-primary"
          >
            Open in Missions →
          </button>
        </div>
        {linked.length === 0 ? (
          <p className="py-3 font-mono-tabular text-xs text-muted">
            No missions assigned. Dispatch one below.
          </p>
        ) : (
          <ul className="divide-y divide-[rgba(137,146,181,0.12)]">
            {linked.map((mission) => {
              const done = mission.status === "completed";
              return (
                <li
                  key={mission.id}
                  className="flex flex-wrap items-center justify-between gap-2 py-2.5"
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono-tabular text-[10px] text-muted">
                        {formatMissionCode(mission.id)}
                      </span>
                      <span
                        className={`font-mono-tabular rounded-[2px] border px-1.5 py-0.5 text-[9px] uppercase ${getPriorityBadgeClass(mission.priority)}`}
                      >
                        {mission.priority}
                      </span>
                      <span
                        className={`font-mono-tabular rounded-[2px] border px-1.5 py-0.5 text-[9px] uppercase ${getStatusBadgeClass(mission.status)}`}
                      >
                        {mission.status}
                      </span>
                    </div>
                    <div
                      className={`mt-0.5 text-sm ${done ? "text-muted line-through" : "text-primary"}`}
                    >
                      {mission.title}
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="font-mono-tabular text-xs text-cyan">
                      +{mission.xp_reward} XP
                    </span>
                    {!done && (
                      <button
                        type="button"
                        disabled={completingId === mission.id}
                        onClick={() => {
                          void onCompleteMission(mission.id);
                        }}
                        className="cmd-btn cmd-btn-cyan"
                      >
                        <CheckIcon className="h-3.5 w-3.5" />
                        <span>{completingId === mission.id ? "..." : "Complete"}</span>
                      </button>
                    )}
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </div>

      <form
        onSubmit={handleAdd}
        className="mt-5 space-y-3 border-t border-hairline pt-4"
        noValidate
      >
        <div className="font-mono-tabular text-[10px] uppercase tracking-[0.16em] text-muted">
          Quick Mission // Pre-assigned to {project.name}
        </div>
        <input
          type="text"
          aria-label="Quick mission title"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="New mission title"
          maxLength={200}
          className="cmd-input"
        />
        <div className="flex items-end gap-3">
          <select
            aria-label="Quick mission priority"
            value={priority}
            onChange={(e) => setPriority(e.target.value as MissionPriority)}
            className="cmd-input"
          >
            <option value="low">Low</option>
            <option value="medium">Medium</option>
            <option value="high">High</option>
            <option value="critical">Critical</option>
          </select>
          <input
            type="number"
            aria-label="Quick mission XP reward"
            min={1}
            max={5000}
            value={xpReward}
            onChange={(e) => setXpReward(e.target.value)}
            className="cmd-input font-mono-tabular w-28"
          />
          <button type="submit" disabled={adding} className="cmd-btn cmd-btn-primary py-2">
            <PlusIcon className="h-3.5 w-3.5" />
            <span>{adding ? "..." : "Add"}</span>
          </button>
        </div>
        {addError && (
          <p role="alert" className="font-mono-tabular text-[11px] text-lavender">
            {addError}
          </p>
        )}
      </form>
    </ReticlePanel>
  );
}

export function GalaxyMapView() {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const { play } = useSound();
  const {
    projects,
    allMissions: missions,
    completingId,
    loading,
    createMission,
    completeMission,
    updateProject,
    setMissionsProjectFilter,
    setMissionsStatusFilter,
  } = useWorkspace();

  const planetParam = searchParams.get("planet");
  const selectedIndex = planetParam
    ? projects.findIndex(
        (p) => p.slug === planetParam || String(p.id) === planetParam,
      )
    : -1;
  const selected = selectedIndex >= 0 ? projects[selectedIndex] : null;

  const handleSelectPlanet = (project: Project | null) => {
    play("click");
    const nextParams = new URLSearchParams(searchParams);
    if (project) {
      nextParams.set("planet", project.slug);
    } else {
      nextParams.delete("planet");
    }
    setSearchParams(nextParams, { replace: true });
  };

  const handleOpenProjectMissions = (project: Project) => {
    play("nav");
    setMissionsProjectFilter(project.id);
    setMissionsStatusFilter("all");
    navigate(`/missions?project=${encodeURIComponent(project.slug)}`);
  };

  return (
    <div className="space-y-5">
      <ReticlePanel variant="holographic" className="p-5 sm:p-6">
        <AsciiHeaderStrip
          code="SEC-03"
          label="ORBITAL SCHEMATIC"
          status="2D MODE"
          className="mb-3"
        />
        <h2 className="font-display text-2xl font-semibold text-primary">Galaxy Map</h2>
        <p className="mt-1 max-w-2xl text-sm leading-relaxed text-muted">
          Select a planet node to open its inspector. Counts and progress are read live from
          the backend. This 2D SVG schematic remains the permanent fallback view.
        </p>
      </ReticlePanel>

      <div className="grid gap-5 lg:grid-cols-12">
        <ReticlePanel className={`p-4 ${selected ? "lg:col-span-6" : "lg:col-span-12"}`}>
          {projects.length === 0 ? (
            <p className="py-8 text-center font-mono-tabular text-xs text-muted">
              {loading ? "Scanning planetary records..." : "No planets detected."}
            </p>
          ) : (
            <svg
              viewBox="0 0 600 340"
              role="group"
              aria-label="Orbital map of project planets"
              className="h-auto w-full"
            >
              <g fill="none" stroke="rgba(137,146,181,0.16)" strokeWidth="1">
                <ellipse cx="300" cy="170" rx="260" ry="130" />
                <ellipse cx="300" cy="170" rx="170" ry="85" />
                <ellipse cx="300" cy="170" rx="80" ry="40" />
              </g>
              <circle cx="300" cy="170" r="9" fill="#65DDF5" opacity="0.85" />
              <text
                x="300"
                y="196"
                textAnchor="middle"
                fontFamily="JetBrains Mono, monospace"
                fontSize="9"
                fill="#8992B5"
              >
                WAYPOINT
              </text>

              {projects.map((project, index) => {
                const slot = ORBIT_SLOTS[index % ORBIT_SLOTS.length];
                const counts = countsFor(missions, project.id);
                const isSelected = selected?.id === project.id;
                const circumference = 2 * Math.PI * (slot.r + 6);
                const dash = (project.progress_pct / 100) * circumference;
                return (
                  <g
                    key={project.id}
                    role="button"
                    tabIndex={0}
                    aria-label={`${project.name}, ${counts.completed} of ${counts.total} missions, ${project.progress_pct}% progress`}
                    aria-pressed={isSelected}
                    onClick={() => handleSelectPlanet(project)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" || e.key === " ") {
                        e.preventDefault();
                        handleSelectPlanet(project);
                      }
                    }}
                    style={{ cursor: "pointer", outline: "none" }}
                  >
                    <line
                      x1="300"
                      y1="170"
                      x2={slot.cx}
                      y2={slot.cy}
                      stroke="rgba(137,146,181,0.12)"
                      strokeDasharray="3 4"
                    />
                    <circle
                      cx={slot.cx}
                      cy={slot.cy}
                      r={slot.r + 6}
                      fill="none"
                      stroke="rgba(137,146,181,0.2)"
                      strokeWidth="2"
                    />
                    <circle
                      cx={slot.cx}
                      cy={slot.cy}
                      r={slot.r + 6}
                      fill="none"
                      stroke="#65DDF5"
                      strokeWidth="2"
                      strokeDasharray={`${dash} ${circumference}`}
                      transform={`rotate(-90 ${slot.cx} ${slot.cy})`}
                    />
                    <circle
                      cx={slot.cx}
                      cy={slot.cy}
                      r={slot.r}
                      fill={isSelected ? "#9166F5" : "#191D38"}
                      stroke={isSelected ? "#B28AFF" : "rgba(137,146,181,0.4)"}
                      strokeWidth="1"
                    />
                    <text
                      x={slot.cx}
                      y={slot.cy + 3}
                      textAnchor="middle"
                      fontFamily="JetBrains Mono, monospace"
                      fontSize="10"
                      fill="#E6E9FF"
                    >
                      {counts.completed}/{counts.total}
                    </text>
                    <text
                      x={slot.cx}
                      y={slot.cy + slot.r + 22}
                      textAnchor="middle"
                      fontFamily="Space Grotesk, sans-serif"
                      fontSize="12"
                      fontWeight="600"
                      fill={isSelected ? "#B28AFF" : "#E6E9FF"}
                    >
                      {project.name}
                    </text>
                    <text
                      x={slot.cx}
                      y={slot.cy + slot.r + 35}
                      textAnchor="middle"
                      fontFamily="JetBrains Mono, monospace"
                      fontSize="9"
                      fill="#8992B5"
                    >
                      {formatPlanetCode(index)} · {project.progress_pct}%
                    </text>
                  </g>
                );
              })}
            </svg>
          )}
        </ReticlePanel>

        {selected && (
          <div className="lg:col-span-6">
            <PlanetInspector
              key={`${selected.id}-${selected.updated_at}`}
              project={selected}
              index={selectedIndex}
              missions={missions}
              completingId={completingId}
              onCreateMission={createMission}
              onCompleteMission={completeMission}
              onUpdateProject={updateProject}
              onOpenProjectMissions={handleOpenProjectMissions}
              onClose={() => handleSelectPlanet(null)}
            />
          </div>
        )}
      </div>

      {!selected && projects.length > 0 && (
        <p className="font-mono-tabular text-[11px] uppercase tracking-[0.14em] text-muted">
          No planet selected // click a node to inspect
        </p>
      )}
    </div>
  );
}
