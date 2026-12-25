import { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { usePreferences, type RenderMode } from "../contexts/PreferencesContext";
import { useSound } from "../contexts/SoundContext";
import { useWorkspace } from "../contexts/WorkspaceContext";
import { SECTORS } from "../lib/sectors";
import { CloseIcon, SearchIcon } from "./Icons";
import { ReticlePanel } from "./ReticlePanel";

interface PaletteItem {
  id: string;
  group: "Sectors" | "Planets" | "Commands" | "Diagnostics";
  label: string;
  hint: string;
  keywords: string;
  run: () => void;
}

interface CommandPaletteProps {
  open: boolean;
  onClose: () => void;
  onReplayBoot: () => void;
  onTriggerQuickAdd: () => void;
  onEasterEggOutput: (message: string) => void;
}

const RENDER_MODE_ORDER: RenderMode[] = ["auto", "2d", "3d"];

export function CommandPalette({
  open,
  onClose,
  onReplayBoot,
  onTriggerQuickAdd,
  onEasterEggOutput,
}: CommandPaletteProps) {
  const navigate = useNavigate();
  const { projects, refreshAll } = useWorkspace();
  const { preferences, effectiveReducedMotion, updatePreferences } =
    usePreferences();
  const { play } = useSound();

  const [query, setQuery] = useState("");
  const [activeIndex, setActiveIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement | null>(null);

  const items = useMemo<PaletteItem[]>(() => {
    const sectorItems: PaletteItem[] = SECTORS.map((sector) => ({
      id: `sector-${sector.id}`,
      group: "Sectors",
      label: sector.label,
      hint: `SEC-${sector.code}${sector.placeholder ? " · STBY" : ""}`,
      keywords: `${sector.path} ${sector.code} ${sector.coords} sector navigate`,
      run: () => {
        play("nav");
        navigate(sector.path);
        onClose();
      },
    }));

    const planetItems: PaletteItem[] = projects.map((project) => ({
      id: `planet-${project.id}`,
      group: "Planets",
      label: `Inspect ${project.name}`,
      hint: `${project.progress_pct}% · ${project.status.toUpperCase()}`,
      keywords: `planet galaxy ${project.slug} ${project.subtitle} inspect`,
      run: () => {
        play("nav");
        navigate(`/galaxy?planet=${encodeURIComponent(project.slug)}`);
        onClose();
      },
    }));

    const nextRenderMode =
      RENDER_MODE_ORDER[
        (RENDER_MODE_ORDER.indexOf(preferences.renderMode) + 1) %
          RENDER_MODE_ORDER.length
      ];

    const commandItems: PaletteItem[] = [
      {
        id: "cmd-quick-add",
        group: "Commands",
        label: "Quick-Add Mission",
        hint: "DECK // FOCUS INPUT",
        keywords: "new create add task mission quick",
        run: () => {
          play("click");
          onClose();
          onTriggerQuickAdd();
        },
      },
      {
        id: "cmd-sync",
        group: "Commands",
        label: "Sync Workspace Telemetry",
        hint: "REFRESH API",
        keywords: "refresh reload fetch health profile missions projects",
        run: () => {
          refreshAll();
          onClose();
        },
      },
      {
        id: "cmd-sound",
        group: "Commands",
        label: "Toggle Sound SFX",
        hint: preferences.soundEnabled ? "CURRENT: ON" : "CURRENT: OFF",
        keywords: "audio sfx mute unmute sound volume",
        run: () => {
          const next = !preferences.soundEnabled;
          updatePreferences({ soundEnabled: next });
          if (next) play("click");
          onClose();
        },
      },
      {
        id: "cmd-render-mode",
        group: "Commands",
        label: "Cycle Render Mode",
        hint: `${preferences.renderMode.toUpperCase()} → ${nextRenderMode.toUpperCase()}`,
        keywords: "2d 3d webgl fallback render mode auto",
        run: () => {
          play("click");
          updatePreferences({ renderMode: nextRenderMode });
          onClose();
        },
      },
      {
        id: "cmd-motion",
        group: "Commands",
        label: "Toggle Reduced Motion",
        hint: effectiveReducedMotion ? "ACTIVE: REDUCED" : "ACTIVE: NORMAL",
        keywords: "accessibility motion animation reduced",
        run: () => {
          play("click");
          updatePreferences({
            reducedMotionOverride:
              preferences.reducedMotionOverride === "reduce" ? "system" : "reduce",
          });
          onClose();
        },
      },
      {
        id: "cmd-boot-toggle",
        group: "Commands",
        label: "Toggle Startup Boot Sequence",
        hint: preferences.bootSequenceEnabled ? "CURRENT: ON" : "CURRENT: OFF",
        keywords: "boot startup intro sequence toggle",
        run: () => {
          play("click");
          updatePreferences({
            bootSequenceEnabled: !preferences.bootSequenceEnabled,
          });
          onClose();
        },
      },
      {
        id: "cmd-companion",
        group: "Commands",
        label: "Toggle Ship Companion",
        hint: preferences.companionEnabled ? "CURRENT: ON" : "CURRENT: OFF",
        keywords: "companion ai widget avatar helper toggle",
        run: () => {
          play("click");
          updatePreferences({
            companionEnabled: !preferences.companionEnabled,
          });
          onClose();
        },
      },
      {
        id: "cmd-boot-replay",
        group: "Commands",
        label: "Replay Boot Sequence",
        hint: "SYS-BOOT",
        keywords: "boot intro restart replay sequence",
        run: () => {
          play("nav");
          onClose();
          onReplayBoot();
        },
      },
    ];

    const diagnosticItems: PaletteItem[] = [
      {
        id: "egg-telemetry",
        group: "Diagnostics",
        label: "telemetry-override",
        hint: "SIGNAL CHECK",
        keywords: "easter egg override diagnostic status nominal",
        run: () => {
          play("complete");
          onEasterEggOutput(
            "TELEMETRY OVERRIDE // ALL 9 SECTORS NOMINAL // WAYPOINT OS",
          );
          onClose();
        },
      },
      {
        id: "egg-ping",
        group: "Diagnostics",
        label: "ascii-ping",
        hint: "CARRIER ECHO",
        keywords: "easter egg ping echo ascii carrier",
        run: () => {
          play("nav");
          onEasterEggOutput(
            "[PING] WAYPOINT-CORE :: CARRIER LOCKED :: 0.42ms :: OK",
          );
          onClose();
        },
      },
    ];

    return [...sectorItems, ...planetItems, ...commandItems, ...diagnosticItems];
  }, [
    projects,
    preferences.soundEnabled,
    preferences.renderMode,
    preferences.reducedMotionOverride,
    preferences.bootSequenceEnabled,
    preferences.companionEnabled,
    effectiveReducedMotion,
    navigate,
    onClose,
    onReplayBoot,
    onTriggerQuickAdd,
    onEasterEggOutput,
    play,
    refreshAll,
    updatePreferences,
  ]);

  const filtered = useMemo(() => {
    const term = query.trim().toLowerCase();
    if (!term) return items;
    return items.filter(
      (item) =>
        item.label.toLowerCase().includes(term) ||
        item.hint.toLowerCase().includes(term) ||
        item.group.toLowerCase().includes(term) ||
        item.keywords.toLowerCase().includes(term),
    );
  }, [items, query]);

  useEffect(() => {
    if (!open) return;
    setQuery("");
    setActiveIndex(0);
    const id = window.setTimeout(() => {
      inputRef.current?.focus();
    }, 10);
    return () => window.clearTimeout(id);
  }, [open]);

  useEffect(() => {
    if (activeIndex >= filtered.length) {
      setActiveIndex(0);
    }
  }, [filtered.length, activeIndex]);

  useEffect(() => {
    if (!open) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        onClose();
      } else if (event.key === "ArrowDown") {
        event.preventDefault();
        setActiveIndex((prev) => (filtered.length ? (prev + 1) % filtered.length : 0));
      } else if (event.key === "ArrowUp") {
        event.preventDefault();
        setActiveIndex((prev) =>
          filtered.length ? (prev - 1 + filtered.length) % filtered.length : 0,
        );
      } else if (event.key === "Enter" && filtered[activeIndex]) {
        event.preventDefault();
        filtered[activeIndex].run();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [open, filtered, activeIndex, onClose]);

  if (!open) return null;

  const grouped: Array<{ group: PaletteItem["group"]; entries: Array<{ item: PaletteItem; flatIndex: number }> }> = [];
  filtered.forEach((item, flatIndex) => {
    let bucket = grouped.find((g) => g.group === item.group);
    if (!bucket) {
      bucket = { group: item.group, entries: [] };
      grouped.push(bucket);
    }
    bucket.entries.push({ item, flatIndex });
  });

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Command Palette"
      className="fixed inset-0 z-[60] flex items-start justify-center bg-space/75 px-4 pt-[12vh] backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="w-full max-w-xl"
        onClick={(event) => event.stopPropagation()}
      >
        <ReticlePanel
          variant="telemetry"
          accent="cyan"
          className="overflow-hidden shadow-hud-cyan"
        >
          <div className="flex items-center gap-2.5 border-b border-hairline px-4 py-3">
            <SearchIcon className="h-4 w-4 shrink-0 text-cyan" />
            <input
              ref={inputRef}
              type="text"
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                setActiveIndex(0);
              }}
              placeholder="Jump to sector, inspect planet, or run command..."
              className="flex-1 bg-transparent font-mono-tabular text-xs text-primary placeholder:text-muted/65 focus:outline-none"
            />
            <button
              type="button"
              onClick={onClose}
              aria-label="Close command palette"
              className="inline-flex h-6 w-6 items-center justify-center rounded-[2px] border border-hairline text-muted hover:border-cyan/40 hover:text-cyan"
            >
              <CloseIcon className="h-3.5 w-3.5" />
            </button>
          </div>

          <div className="max-h-[55vh] overflow-y-auto p-2">
            {filtered.length === 0 ? (
              <div className="px-3 py-8 text-center font-mono-tabular text-xs text-muted">
                No matching sectors or commands.
              </div>
            ) : (
              grouped.map((bucket) => (
                <div key={bucket.group} className="mb-2 last:mb-0">
                  <div className="px-2.5 py-1 font-mono-tabular text-[9px] uppercase tracking-[0.18em] text-muted/75">
                    {bucket.group}
                  </div>
                  <div className="space-y-0.5">
                    {bucket.entries.map(({ item, flatIndex }) => {
                      const active = flatIndex === activeIndex;
                      return (
                        <button
                          key={item.id}
                          type="button"
                          onMouseEnter={() => setActiveIndex(flatIndex)}
                          onClick={item.run}
                          className={`flex w-full items-center justify-between gap-3 rounded-[3px] border px-2.5 py-2 text-left transition-colors ${
                            active
                              ? "border-cyan/40 bg-cyan/10 text-primary"
                              : "border-transparent text-muted hover:text-primary"
                          }`}
                        >
                          <span className="truncate text-xs font-medium">
                            {item.label}
                          </span>
                          <span
                            className={`font-mono-tabular shrink-0 text-[10px] uppercase tracking-[0.1em] ${
                              active ? "text-cyan" : "text-muted/75"
                            }`}
                          >
                            {item.hint}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              ))
            )}
          </div>

          <div className="flex items-center justify-between border-t border-hairline bg-navy/70 px-4 py-2 font-mono-tabular text-[9px] uppercase tracking-[0.14em] text-muted">
            <span>↑↓ Navigate · Enter Execute</span>
            <span>Esc Close</span>
          </div>
        </ReticlePanel>
      </div>
    </div>
  );
}
