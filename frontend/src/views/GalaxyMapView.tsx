import { lazy, Suspense, useMemo, useState, type FormEvent } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { AsciiHeaderStrip } from "../components/AsciiHeaderStrip";
import { CheckIcon, PlusIcon } from "../components/Icons";
import { ReticlePanel } from "../components/ReticlePanel";
import { WebGLErrorBoundary } from "../components/WebGLErrorBoundary";
import { usePreferences } from "../contexts/PreferencesContext";
import { useSound } from "../contexts/SoundContext";
import { useWorkspace } from "../contexts/WorkspaceContext";
import { canUse3D, isWebGLAvailable } from "../lib/webgl";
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

const LazyGalaxyMap3DScene = lazy(
  () => import("../components/three/GalaxyMap3DScene"),
);

const STATUS_OPTIONS: ProjectStatus[] = ["active", "paused", "completed", "archived"];

const ORBIT_SLOTS = [
  { cx: 145, cy: 205, r: 28 },
  { cx: 365, cy: 78, r: 28 },
  { cx: 520, cy: 225, r: 28 },
  { cx: 245, cy: 300, r: 26 },
  { cx: 435, cy: 305, r: 26 },
  { cx: 105, cy: 92, r: 26 },
];

const SCHEMATIC_STARS: ReadonlyArray<{ x: number; y: number; r: number; o: number }> = [
  { x: 42, y: 40, r: 1.1, o: 0.45 },
  { x: 188, y: 34, r: 0.8, o: 0.3 },
  { x: 495, y: 48, r: 1.2, o: 0.4 },
  { x: 590, y: 112, r: 0.9, o: 0.32 },
  { x: 572, y: 325, r: 1.0, o: 0.38 },
  { x: 64, y: 332, r: 0.9, o: 0.3 },
  { x: 268, y: 142, r: 0.7, o: 0.25 },
  { x: 416, y: 162, r: 0.8, o: 0.28 },
];

function getStatusStroke(status: string): string {
  switch (status) {
    case "completed":
      return "#65DDF5";
    case "paused":
      return "#B28AFF";
    case "archived":
      return "rgba(137, 146, 181, 0.45)";
    default:
      return "#9166F5";
  }
}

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
  feedbackByMission,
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
  feedbackByMission: Record<number, { alreadyAwarded: boolean; xpDelta: number }>;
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
    <ReticlePanel variant="holographic" accent="lavender" className="p-5">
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

      <div className="mt-4 grid grid-cols-3 gap-2.5">
        <div className="rounded-[3px] border border-hairline bg-navy/80 px-3 py-2">
          <div className="font-mono-tabular text-[9px] uppercase tracking-[0.14em] text-muted">
            Missions
          </div>
          <div className="font-mono-tabular mt-0.5 text-lg font-semibold text-lavender">
            {counts.completed}/{counts.total}
          </div>
        </div>
        <div className="rounded-[3px] border border-hairline bg-navy/80 px-3 py-2">
          <div className="font-mono-tabular text-[9px] uppercase tracking-[0.14em] text-muted">
            Orbit
          </div>
          <div className="font-mono-tabular mt-0.5 text-lg font-semibold text-cyan">
            {project.progress_pct}%
          </div>
        </div>
        <div className="rounded-[3px] border border-hairline bg-navy/80 px-3 py-2">
          <div className="font-mono-tabular text-[9px] uppercase tracking-[0.14em] text-muted">
            Status
          </div>
          <div className="font-mono-tabular mt-0.5 text-xs font-semibold uppercase text-primary">
            {project.status}
          </div>
        </div>
      </div>

      <div className="mt-4 space-y-3 border-t border-hairline pt-4">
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
        <input
          type="range"
          min={0}
          max={100}
          aria-label="Adjust orbit progress percentage"
          value={
            Number.isFinite(Number.parseInt(progress, 10))
              ? Math.max(0, Math.min(100, Number.parseInt(progress, 10)))
              : 0
          }
          onChange={(e) => setProgress(e.target.value)}
          className="h-1.5 w-full cursor-pointer accent-cyan"
        />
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

      <div className="mt-4 border-t border-hairline pt-4">
        <div className="mb-2 flex items-center justify-between">
          <div className="font-mono-tabular text-[10px] uppercase tracking-[0.16em] text-muted">
            Assigned Missions ({linked.length})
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
          <ul className="space-y-2">
            {linked.map((mission) => {
              const done = mission.status === "completed";
              const feedback = feedbackByMission[mission.id];
              return (
                <li
                  key={mission.id}
                  className={`flex flex-wrap items-center justify-between gap-2 rounded-[3px] border border-hairline bg-navy/65 px-3 py-2.5 ${
                    done ? "border-l-2 border-l-cyan" : "border-l-2 border-l-violet/60"
                  }`}
                >
                  <div className="min-w-0 flex-1 space-y-1">
                    <div className="flex flex-wrap items-center gap-1.5">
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
                      className={`text-sm ${done ? "text-muted line-through" : "text-primary"}`}
                    >
                      {mission.title}
                    </div>
                    {feedback && (
                      <span
                        className={`inline-block font-mono-tabular rounded-[2px] border px-1.5 py-0.5 text-[9px] ${
                          feedback.alreadyAwarded
                            ? "border-lavender/40 bg-lavender/10 text-lavender"
                            : "border-cyan/40 bg-cyan/10 text-cyan"
                        }`}
                      >
                        {feedback.alreadyAwarded
                          ? "already_awarded: true · +0 XP"
                          : `already_awarded: false · +${feedback.xpDelta} XP`}
                      </span>
                    )}
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="font-mono-tabular text-xs text-cyan">
                      +{mission.xp_reward} XP
                    </span>
                    <button
                      type="button"
                      disabled={completingId === mission.id}
                      onClick={() => {
                        void onCompleteMission(mission.id);
                      }}
                      className={`cmd-btn ${done ? "cmd-btn-ghost" : "cmd-btn-cyan"}`}
                    >
                      <CheckIcon className="h-3.5 w-3.5" />
                      <span>
                        {completingId === mission.id
                          ? "..."
                          : done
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
      </div>

      <form
        onSubmit={handleAdd}
        className="mt-4 space-y-3 border-t border-hairline pt-4"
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
  const { preferences, effectiveReducedMotion, updatePreferences } =
    usePreferences();
  const {
    projects,
    allMissions: missions,
    completingId,
    feedbackByMission,
    loading,
    createMission,
    completeMission,
    updateProject,
    setMissionsProjectFilter,
    setMissionsStatusFilter,
  } = useWorkspace();

  const [webglFailed, setWebglFailed] = useState(false);
  const webglSupported = useMemo(() => isWebGLAvailable(), []);
  const use3D =
    !webglFailed &&
    canUse3D(preferences.renderMode, effectiveReducedMotion, webglSupported);

  const fallbackReason = webglFailed
    ? "WebGL Context Lost"
    : !webglSupported
      ? "No WebGL"
      : effectiveReducedMotion
        ? "Reduced Motion"
        : preferences.renderMode === "2d"
          ? "Manual 2D"
          : null;

  const planetParam = searchParams.get("planet");
  const selectedIndex = planetParam
    ? projects.findIndex(
        (p) => p.slug === planetParam || String(p.id) === planetParam,
      )
    : -1;
  const selected = selectedIndex >= 0 ? projects[selectedIndex] : null;

  const linkedTotal = missions.filter((m) => m.project_id !== null).length;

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

  const renderSvgSchematic = () => (
    <>
      <svg
        viewBox="0 0 640 380"
        role="group"
        aria-label="Orbital map of project planets"
        className="h-auto w-full rounded-[3px] border border-hairline bg-space/70"
      >
        {SCHEMATIC_STARS.map((star, idx) => (
          <circle
            key={idx}
            cx={star.x}
            cy={star.y}
            r={star.r}
            fill={idx % 2 === 0 ? "#65DDF5" : "#E6E9FF"}
            opacity={star.o}
          />
        ))}

        <g fill="none" stroke="rgba(137,146,181,0.14)" strokeWidth="1">
          <line x1="20" y1="190" x2="620" y2="190" strokeDasharray="2 6" />
          <line x1="320" y1="20" x2="320" y2="360" strokeDasharray="2 6" />
          <ellipse cx="320" cy="190" rx="268" ry="140" />
          <ellipse cx="320" cy="190" rx="185" ry="96" strokeDasharray="4 6" />
          <ellipse cx="320" cy="190" rx="92" ry="48" />
        </g>

        <g
          fontFamily="JetBrains Mono, monospace"
          fontSize="8"
          fill="rgba(137,146,181,0.55)"
        >
          <text x="320" y="15" textAnchor="middle">
            000°
          </text>
          <text x="628" y="193" textAnchor="end">
            090°
          </text>
          <text x="320" y="372" textAnchor="middle">
            180°
          </text>
          <text x="12" y="193" textAnchor="start">
            270°
          </text>
        </g>

        <g>
          <circle
            cx="320"
            cy="190"
            r="16"
            fill="none"
            stroke="rgba(101,221,245,0.3)"
            strokeDasharray="3 3"
          />
          <circle cx="320" cy="190" r="7" fill="#65DDF5" opacity="0.9" />
          <text
            x="320"
            y="218"
            textAnchor="middle"
            fontFamily="JetBrains Mono, monospace"
            fontSize="8"
            fill="#8992B5"
            letterSpacing="1.2"
          >
            WAYPOINT
          </text>
        </g>

        {projects.map((project, index) => {
          const slot = ORBIT_SLOTS[index % ORBIT_SLOTS.length];
          const linked = missions.filter((m) => m.project_id === project.id);
          const counts = {
            total: linked.length,
            completed: linked.filter((m) => m.status === "completed").length,
          };
          const isSelected = selected?.id === project.id;
          const circumference = 2 * Math.PI * (slot.r + 7);
          const dash = (project.progress_pct / 100) * circumference;
          const satList = linked.slice(0, 6);
          const retR = slot.r + 14;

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
                x1="320"
                y1="190"
                x2={slot.cx}
                y2={slot.cy}
                stroke={
                  isSelected ? "rgba(178,138,255,0.45)" : "rgba(137,146,181,0.14)"
                }
                strokeDasharray="3 4"
              />

              {isSelected && (
                <g stroke="#65DDF5" strokeWidth="1.4" fill="none">
                  <path
                    d={`M${slot.cx - retR} ${slot.cy - retR + 8} V${slot.cy - retR} H${slot.cx - retR + 8}`}
                  />
                  <path
                    d={`M${slot.cx + retR - 8} ${slot.cy - retR} H${slot.cx + retR} V${slot.cy - retR + 8}`}
                  />
                  <path
                    d={`M${slot.cx - retR} ${slot.cy + retR - 8} V${slot.cy + retR} H${slot.cx - retR + 8}`}
                  />
                  <path
                    d={`M${slot.cx + retR - 8} ${slot.cy + retR} H${slot.cx + retR} V${slot.cy + retR - 8}`}
                  />
                </g>
              )}

              <circle
                cx={slot.cx}
                cy={slot.cy}
                r={slot.r + 7}
                fill="none"
                stroke="rgba(137,146,181,0.22)"
                strokeWidth="2"
              />
              <circle
                cx={slot.cx}
                cy={slot.cy}
                r={slot.r + 7}
                fill="none"
                stroke="#65DDF5"
                strokeWidth="2.2"
                strokeDasharray={`${dash} ${circumference}`}
                transform={`rotate(-90 ${slot.cx} ${slot.cy})`}
              />
              <circle
                cx={slot.cx}
                cy={slot.cy}
                r={slot.r}
                fill={isSelected ? "#9166F5" : "#191D38"}
                stroke={isSelected ? "#B28AFF" : getStatusStroke(project.status)}
                strokeWidth="1.4"
              />

              {satList.map((m, satIdx) => {
                const angle =
                  (satIdx / Math.max(satList.length, 1)) * Math.PI * 2 - Math.PI / 2;
                const sx = slot.cx + Math.cos(angle) * (slot.r + 12);
                const sy = slot.cy + Math.sin(angle) * (slot.r + 12);
                return (
                  <circle
                    key={m.id}
                    cx={sx}
                    cy={sy}
                    r="2.4"
                    fill={m.status === "completed" ? "#65DDF5" : "#B28AFF"}
                    opacity={m.status === "completed" ? 0.95 : 0.7}
                  />
                );
              })}

              <text
                x={slot.cx}
                y={slot.cy + 3.5}
                textAnchor="middle"
                fontFamily="JetBrains Mono, monospace"
                fontSize="10"
                fontWeight="600"
                fill="#E6E9FF"
              >
                {counts.completed}/{counts.total}
              </text>
              <text
                x={slot.cx}
                y={slot.cy + slot.r + 24}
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
                y={slot.cy + slot.r + 36}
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

      <div className="mt-3 flex flex-wrap items-center justify-between gap-2 font-mono-tabular text-[9px] uppercase tracking-[0.14em] text-muted">
        <div className="flex flex-wrap items-center gap-3">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full bg-violet" />
            Active
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full bg-lavender" />
            Paused
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full bg-cyan" />
            Completed / Orbit Arc
          </span>
        </div>
        <span>Satellites = Linked Missions</span>
      </div>
    </>
  );

  return (
    <div className="space-y-5">
      <ReticlePanel variant="holographic" className="p-5 sm:p-6">
        <AsciiHeaderStrip
          code="SEC-03"
          label="ORBITAL MAP"
          status={use3D ? "3D WEBGL ACTIVE" : `2D FALLBACK${fallbackReason ? ` · ${fallbackReason.toUpperCase()}` : ""}`}
          className="mb-3"
        />
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h2 className="font-display text-2xl font-semibold text-primary">
              Galaxy Map
            </h2>
            <p className="mt-1 max-w-2xl text-sm leading-relaxed text-muted">
              {use3D
                ? "Interactive 3D orbital system with damped camera focus, progress rings, and mission satellites. Switch to 2D SVG anytime."
                : "High-precision 2D SVG orbital schematic and Planet Inspector (automatic fallback under reduced motion or unavailable WebGL)."}
            </p>
          </div>
          <div className="font-mono-tabular flex flex-wrap items-center gap-2 text-[10px] uppercase tracking-[0.12em]">
            <span className="rounded-[2px] border border-hairline bg-navy px-2 py-1 text-muted">
              Planets <span className="ml-1 text-primary">{projects.length}</span>
            </span>
            <span className="rounded-[2px] border border-hairline bg-navy px-2 py-1 text-muted">
              Linked <span className="ml-1 text-lavender">{linkedTotal}</span>
            </span>
            <div className="inline-flex items-center gap-1 rounded-[3px] border border-hairline bg-navy p-0.5">
              <button
                type="button"
                onClick={() => {
                  play("click");
                  setWebglFailed(false);
                  updatePreferences({ renderMode: "3d" });
                }}
                disabled={!webglSupported || effectiveReducedMotion}
                title={
                  !webglSupported
                    ? "WebGL unavailable"
                    : effectiveReducedMotion
                      ? "Disabled while reduced motion is active"
                      : "Switch to 3D orbital view"
                }
                className={`rounded-[2px] px-2 py-0.5 transition-colors disabled:opacity-40 ${
                  use3D
                    ? "bg-cyan/15 text-cyan"
                    : "text-muted hover:text-primary"
                }`}
              >
                3D
              </button>
              <button
                type="button"
                onClick={() => {
                  play("click");
                  updatePreferences({ renderMode: "2d" });
                }}
                className={`rounded-[2px] px-2 py-0.5 transition-colors ${
                  !use3D
                    ? "bg-cyan/15 text-cyan"
                    : "text-muted hover:text-primary"
                }`}
              >
                2D SVG
              </button>
            </div>
          </div>
        </div>

        {projects.length > 0 && (
          <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-hairline pt-3.5">
            {projects.map((project, index) => {
              const counts = countsFor(missions, project.id);
              const active = selected?.id === project.id;
              return (
                <button
                  key={project.id}
                  type="button"
                  onClick={() => handleSelectPlanet(project)}
                  className={`cmd-btn ${active ? "cmd-btn-cyan" : "cmd-btn-ghost"}`}
                >
                  <span className="text-muted/80">{formatPlanetCode(index)}</span>
                  <span>{project.name}</span>
                  <span className={active ? "text-cyan" : "text-lavender"}>
                    {counts.completed}/{counts.total}
                  </span>
                </button>
              );
            })}
          </div>
        )}
      </ReticlePanel>

      <div className="grid gap-5 lg:grid-cols-12">
        <ReticlePanel
          variant="telemetry"
          scanlines
          className="flex flex-col p-4 lg:col-span-7"
        >
          {projects.length === 0 ? (
            <p className="py-12 text-center font-mono-tabular text-xs text-muted">
              {loading ? "Scanning planetary records..." : "No planets detected."}
            </p>
          ) : use3D ? (
            <>
              <div className="h-[380px] w-full overflow-hidden rounded-[3px] border border-hairline bg-space sm:h-[420px]">
                <WebGLErrorBoundary
                  fallback={renderSvgSchematic()}
                  onError={() => setWebglFailed(true)}
                >
                  <Suspense
                    fallback={
                      <div className="flex h-full items-center justify-center font-mono-tabular text-xs uppercase tracking-[0.14em] text-cyan">
                        Initializing 3D Orbital Engine...
                      </div>
                    }
                  >
                    <LazyGalaxyMap3DScene
                      projects={projects}
                      missions={missions}
                      selectedProjectId={selected?.id ?? null}
                      onSelectProject={handleSelectPlanet}
                      onContextLost={() => setWebglFailed(true)}
                    />
                  </Suspense>
                </WebGLErrorBoundary>
              </div>
              <div className="mt-3 flex flex-wrap items-center justify-between gap-2 font-mono-tabular text-[9px] uppercase tracking-[0.14em] text-muted">
                <span>Drag to Orbit · Scroll to Zoom · Click Planet to Focus</span>
                <span>2D SVG Fallback Available Above</span>
              </div>
            </>
          ) : (
            renderSvgSchematic()
          )}
        </ReticlePanel>

        <div className="lg:col-span-5">
          {selected ? (
            <PlanetInspector
              key={`${selected.id}-${selected.updated_at}`}
              project={selected}
              index={selectedIndex}
              missions={missions}
              completingId={completingId}
              feedbackByMission={feedbackByMission}
              onCreateMission={createMission}
              onCompleteMission={completeMission}
              onUpdateProject={updateProject}
              onOpenProjectMissions={handleOpenProjectMissions}
              onClose={() => handleSelectPlanet(null)}
            />
          ) : (
            <ReticlePanel variant="inset" accent="muted" className="p-5">
              <div className="font-mono-tabular text-[10px] uppercase tracking-[0.16em] text-muted">
                Planet Inspector // Standby
              </div>
              <h3 className="font-display mt-1 text-lg font-semibold text-primary">
                Select an Orbital Node
              </h3>
              <p className="mt-1.5 text-xs leading-relaxed text-muted">
                Click any planet on the schematic or pick one below to inspect assigned
                missions, dispatch quick tasks, or update orbit progress and status.
              </p>
              <div className="mt-4 space-y-2">
                {projects.map((project, index) => {
                  const counts = countsFor(missions, project.id);
                  return (
                    <button
                      key={project.id}
                      type="button"
                      onClick={() => handleSelectPlanet(project)}
                      className="flex w-full items-center justify-between rounded-[3px] border border-hairline bg-panel/70 px-3 py-2.5 text-left transition-colors hover:border-cyan/40"
                    >
                      <div>
                        <div className="font-mono-tabular text-[9px] uppercase tracking-[0.12em] text-cyan">
                          {formatPlanetCode(index)} · {project.status}
                        </div>
                        <div className="font-display text-sm font-semibold text-primary">
                          {project.name}
                        </div>
                      </div>
                      <div className="text-right font-mono-tabular text-[10px]">
                        <div className="text-lavender">
                          {counts.completed}/{counts.total} MSN
                        </div>
                        <div className="text-muted">{project.progress_pct}%</div>
                      </div>
                    </button>
                  );
                })}
              </div>
            </ReticlePanel>
          )}
        </div>
      </div>
    </div>
  );
}
