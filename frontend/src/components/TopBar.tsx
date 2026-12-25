import { usePreferences } from "../contexts/PreferencesContext";
import { useSound } from "../contexts/SoundContext";
import { useWorkspace } from "../contexts/WorkspaceContext";
import {
  CommandIcon,
  MenuIcon,
  MotionIcon,
  PowerIcon,
  VolumeIcon,
  VolumeMuteIcon,
} from "./Icons";

interface TopBarProps {
  sectorCode: string;
  sectorCoords: string;
  sectionLabel: string;
  onOpenMobileMenu: () => void;
  onOpenPalette: () => void;
  onReplayBoot: () => void;
}

function formatTacticalDate(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export function TopBar({
  sectorCode,
  sectorCoords,
  sectionLabel,
  onOpenMobileMenu,
  onOpenPalette,
  onReplayBoot,
}: TopBarProps) {
  const { linkState, health, profile, refreshAll } = useWorkspace();
  const { preferences, effectiveReducedMotion, updatePreferences } =
    usePreferences();
  const { play } = useSound();

  const healthBadgeClass =
    linkState === "online"
      ? "border-cyan/40 bg-cyan/10 text-cyan"
      : linkState === "offline"
        ? "border-lavender/45 bg-lavender/10 text-lavender"
        : "border-hairline bg-panel text-muted";

  const healthDotClass =
    linkState === "online"
      ? "bg-cyan"
      : linkState === "offline"
        ? "bg-lavender"
        : "bg-muted";

  const healthTooltip = health
    ? `${health.service} v${health.version} (${health.status})`
    : `API status: ${linkState}`;

  const toggleSound = () => {
    const next = !preferences.soundEnabled;
    updatePreferences({ soundEnabled: next });
    if (next) {
      play("click");
    }
  };

  const toggleMotion = () => {
    play("click");
    updatePreferences({
      reducedMotionOverride:
        preferences.reducedMotionOverride === "reduce" ? "system" : "reduce",
    });
  };

  return (
    <header className="sticky top-0 z-30 border-b border-hairline bg-navy/90 backdrop-blur-md">
      <div className="flex h-12 items-center justify-between gap-2 px-3 sm:px-4 lg:px-6">
        <div className="flex min-w-0 items-center gap-2.5">
          <button
            type="button"
            onClick={() => {
              play("click");
              onOpenMobileMenu();
            }}
            aria-label="Open navigation menu"
            className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-[3px] border border-hairline text-muted hover:border-cyan/40 hover:text-cyan md:hidden"
          >
            <MenuIcon />
          </button>
          <div className="flex min-w-0 items-baseline gap-2.5">
            <h1 className="font-display shrink-0 text-sm font-semibold tracking-[0.12em] text-primary sm:text-base">
              WAYPOINT
              <span className="font-mono-tabular ml-2 text-xs font-normal tracking-[0.14em] text-muted">
                // SEC-{sectorCode}
              </span>
            </h1>
            <span className="hidden truncate border-l border-hairline pl-2.5 font-mono-tabular text-[11px] uppercase tracking-[0.14em] text-muted sm:inline">
              {sectionLabel}
            </span>
            <span className="hidden truncate border-l border-hairline pl-2.5 font-mono-tabular text-[10px] tracking-[0.12em] text-cyan/75 xl:inline">
              {sectorCoords}
            </span>
          </div>
        </div>

        <div className="font-mono-tabular flex shrink-0 items-center gap-1.5 sm:gap-2">
          <button
            type="button"
            onClick={() => {
              play("click");
              onOpenPalette();
            }}
            title="Open Command Palette (Ctrl/Cmd+K)"
            aria-label="Open Command Palette"
            className="hidden items-center gap-1.5 rounded-[3px] border border-hairline bg-panel/80 px-2 py-1 text-[10px] uppercase tracking-[0.1em] text-muted transition-colors hover:border-cyan/45 hover:text-primary sm:inline-flex"
          >
            <CommandIcon className="h-3.5 w-3.5 text-cyan" />
            <span>K</span>
          </button>

          <button
            type="button"
            onClick={toggleSound}
            title={
              preferences.soundEnabled
                ? "Sound SFX: ON (click to mute)"
                : "Sound SFX: OFF (click to enable)"
            }
            aria-label={preferences.soundEnabled ? "Mute sound" : "Enable sound"}
            aria-pressed={preferences.soundEnabled}
            className={`inline-flex h-7 w-7 items-center justify-center rounded-[3px] border transition-colors ${
              preferences.soundEnabled
                ? "border-cyan/35 bg-cyan/10 text-cyan hover:border-cyan/60"
                : "border-hairline bg-panel/60 text-muted hover:border-hairline hover:text-primary"
            }`}
          >
            {preferences.soundEnabled ? (
              <VolumeIcon className="h-3.5 w-3.5" />
            ) : (
              <VolumeMuteIcon className="h-3.5 w-3.5" />
            )}
          </button>

          <button
            type="button"
            onClick={toggleMotion}
            title={
              effectiveReducedMotion
                ? "Reduced motion active (click to reset to system)"
                : "Motion enabled (click to force reduced motion)"
            }
            aria-label="Toggle reduced motion"
            aria-pressed={effectiveReducedMotion}
            className={`hidden h-7 w-7 items-center justify-center rounded-[3px] border transition-colors sm:inline-flex ${
              effectiveReducedMotion
                ? "border-lavender/45 bg-lavender/10 text-lavender hover:border-lavender/70"
                : "border-hairline bg-panel/60 text-muted hover:border-cyan/40 hover:text-cyan"
            }`}
          >
            <MotionIcon className="h-3.5 w-3.5" />
          </button>

          <button
            type="button"
            onClick={() => {
              play("nav");
              onReplayBoot();
            }}
            title="Replay Boot Sequence"
            aria-label="Replay Boot Sequence"
            className="hidden h-7 w-7 items-center justify-center rounded-[3px] border border-hairline bg-panel/60 text-muted transition-colors hover:border-cyan/45 hover:text-cyan md:inline-flex"
          >
            <PowerIcon className="h-3.5 w-3.5" />
          </button>

          <button
            type="button"
            onClick={refreshAll}
            title={`${healthTooltip} — click to refresh telemetry`}
            className={`inline-flex items-center gap-1.5 rounded-[3px] border px-2 py-1 text-[10px] uppercase tracking-[0.12em] transition-colors ${healthBadgeClass}`}
          >
            <span className={`h-1.5 w-1.5 rounded-full ${healthDotClass}`} />
            <span className="hidden xs:inline sm:inline">{linkState}</span>
          </button>

          <span className="hidden text-[11px] text-muted 2xl:inline">
            {formatTacticalDate(new Date())}
          </span>

          <div
            title={
              profile
                ? `Authoritative profile (${profile.user_id}): ${profile.completed_missions}/${profile.total_missions} completed · streak ${profile.current_streak}`
                : "Awaiting authoritative profile from GET /api/v1/profile"
            }
            className="inline-flex items-center gap-2 rounded-[3px] border border-violet/45 bg-violet/10 px-2.5 py-1 text-[11px]"
          >
            <span className="text-lavender">
              LVL {profile ? String(profile.level).padStart(2, "0") : "--"}
            </span>
            <span className="text-muted">//</span>
            <span className="text-primary">
              {profile ? `${profile.total_xp} XP` : "— XP"}
            </span>
          </div>
        </div>
      </div>
    </header>
  );
}
