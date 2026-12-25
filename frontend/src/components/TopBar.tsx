import type { HealthResponse, ProfileSummary } from "../lib/api";
import { MenuIcon } from "./Icons";

export type LinkState = "checking" | "online" | "offline";

interface TopBarProps {
  sectionLabel: string;
  linkState: LinkState;
  health: HealthResponse | null;
  profile: ProfileSummary | null;
  onOpenMobileMenu: () => void;
  onRefresh: () => void;
}

function formatTacticalDate(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export function TopBar({
  sectionLabel,
  linkState,
  health,
  profile,
  onOpenMobileMenu,
  onRefresh,
}: TopBarProps) {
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

  return (
    <header className="sticky top-0 z-30 border-b border-hairline bg-navy">
      <div className="flex h-12 items-center justify-between gap-3 px-4 lg:px-6">
        <div className="flex min-w-0 items-center gap-3">
          <button
            type="button"
            onClick={onOpenMobileMenu}
            aria-label="Open navigation menu"
            className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-[3px] border border-hairline text-muted hover:border-cyan/40 hover:text-cyan md:hidden"
          >
            <MenuIcon />
          </button>
          <div className="flex min-w-0 items-baseline gap-2.5">
            <h1 className="font-display shrink-0 text-sm font-semibold tracking-[0.12em] text-primary sm:text-base">
              WAYPOINT
              <span className="font-mono-tabular ml-2 text-xs font-normal tracking-[0.14em] text-muted">
                // SEC-01
              </span>
            </h1>
            <span className="hidden truncate border-l border-hairline pl-2.5 font-mono-tabular text-[11px] uppercase tracking-[0.14em] text-muted sm:inline">
              {sectionLabel}
            </span>
          </div>
        </div>

        <div className="font-mono-tabular flex shrink-0 items-center gap-2 sm:gap-3">
          <button
            type="button"
            onClick={onRefresh}
            title={`${healthTooltip} — click to refresh telemetry`}
            className={`inline-flex items-center gap-1.5 rounded-[3px] border px-2 py-1 text-[10px] uppercase tracking-[0.12em] transition-colors ${healthBadgeClass}`}
          >
            <span className={`h-1.5 w-1.5 rounded-full ${healthDotClass}`} />
            <span>{linkState}</span>
          </button>

          <span className="hidden text-[11px] text-muted lg:inline">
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
