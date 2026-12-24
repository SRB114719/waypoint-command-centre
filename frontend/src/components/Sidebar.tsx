import type { ComponentType } from "react";
import {
  AchievementsIcon,
  CloseIcon,
  CollapseIcon,
  CommandDeckIcon,
  GalaxyIcon,
  LogsIcon,
  MenuIcon,
  MissionsIcon,
  ResearchIcon,
  SettingsIcon,
} from "./Icons";

export type NavSectionId =
  | "command-deck"
  | "missions"
  | "galaxy-map"
  | "research-lab"
  | "achievements"
  | "activity-logs"
  | "system-settings";

export interface NavItem {
  id: NavSectionId;
  code: string;
  label: string;
  shortLabel: string;
  placeholder: boolean;
  icon: ComponentType<{ className?: string }>;
}

export const NAV_ITEMS: NavItem[] = [
  {
    id: "command-deck",
    code: "01",
    label: "Command Deck",
    shortLabel: "Deck",
    placeholder: false,
    icon: CommandDeckIcon,
  },
  {
    id: "missions",
    code: "02",
    label: "Missions",
    shortLabel: "Missions",
    placeholder: false,
    icon: MissionsIcon,
  },
  {
    id: "galaxy-map",
    code: "03",
    label: "Galaxy Map",
    shortLabel: "Galaxy",
    placeholder: true,
    icon: GalaxyIcon,
  },
  {
    id: "research-lab",
    code: "04",
    label: "Research Lab",
    shortLabel: "Lab",
    placeholder: true,
    icon: ResearchIcon,
  },
  {
    id: "achievements",
    code: "05",
    label: "Achievements",
    shortLabel: "Awards",
    placeholder: true,
    icon: AchievementsIcon,
  },
  {
    id: "activity-logs",
    code: "06",
    label: "Activity Logs",
    shortLabel: "Logs",
    placeholder: true,
    icon: LogsIcon,
  },
  {
    id: "system-settings",
    code: "07",
    label: "System Settings",
    shortLabel: "Settings",
    placeholder: true,
    icon: SettingsIcon,
  },
];

interface SidebarProps {
  activeSection: NavSectionId;
  collapsed: boolean;
  mobileOpen: boolean;
  onSelect: (section: NavSectionId) => void;
  onToggleCollapse: () => void;
  onOpenMobile: () => void;
  onCloseMobile: () => void;
}

export function Sidebar({
  activeSection,
  collapsed,
  mobileOpen,
  onSelect,
  onToggleCollapse,
  onOpenMobile,
  onCloseMobile,
}: SidebarProps) {
  const handlePick = (id: NavSectionId) => {
    onSelect(id);
    onCloseMobile();
  };

  return (
    <>
      <aside
        aria-label="Primary navigation"
        className={`hidden shrink-0 flex-col border-r border-hairline bg-navy transition-[width] duration-150 md:flex ${
          collapsed ? "w-16" : "w-60"
        }`}
      >
        <div
          className={`flex h-12 items-center border-b border-hairline ${
            collapsed ? "justify-center px-2" : "justify-between px-4"
          }`}
        >
          {!collapsed && (
            <div className="flex items-center gap-2 overflow-hidden">
              <span className="h-2 w-2 shrink-0 rounded-[1px] bg-cyan" />
              <span className="font-mono-tabular truncate text-[11px] font-medium uppercase tracking-[0.18em] text-muted">
                Nav Matrix
              </span>
            </div>
          )}
          <button
            type="button"
            onClick={onToggleCollapse}
            title={collapsed ? "Expand sidebar" : "Collapse sidebar"}
            aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
            className="inline-flex h-7 w-7 items-center justify-center rounded-[3px] border border-hairline text-muted transition-colors hover:border-cyan/40 hover:text-cyan"
          >
            <CollapseIcon className={`transition-transform duration-150 ${collapsed ? "rotate-180" : ""}`} />
          </button>
        </div>

        <nav className="flex-1 space-y-1 p-2">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = activeSection === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handlePick(item.id)}
                title={collapsed ? item.label : undefined}
                aria-current={isActive ? "page" : undefined}
                className={`group relative flex w-full items-center gap-2.5 rounded-[3px] border px-2.5 py-2 text-left text-xs transition-colors ${
                  isActive
                    ? "border-cyan/35 bg-panel text-primary"
                    : "border-transparent text-muted hover:border-hairline hover:bg-panel/60 hover:text-primary"
                } ${collapsed ? "justify-center" : ""}`}
              >
                {isActive && (
                  <span
                    aria-hidden="true"
                    className="absolute bottom-1 left-0 top-1 w-0.5 bg-cyan"
                  />
                )}
                <Icon className={`shrink-0 ${isActive ? "text-cyan" : "text-muted group-hover:text-primary"}`} />
                {!collapsed && (
                  <>
                    <span className="flex-1 truncate font-medium">{item.label}</span>
                    {item.placeholder ? (
                      <span className="font-mono-tabular text-[9px] uppercase tracking-[0.12em] text-muted/70">
                        STBY
                      </span>
                    ) : (
                      <span className="font-mono-tabular text-[10px] text-muted/70">
                        {item.code}
                      </span>
                    )}
                  </>
                )}
              </button>
            );
          })}
        </nav>

        <div className={`border-t border-hairline p-3 ${collapsed ? "text-center" : ""}`}>
          <div className="font-mono-tabular text-[10px] uppercase tracking-[0.14em] text-muted">
            {collapsed ? "M1" : "NODE // LOCAL-01"}
          </div>
          {!collapsed && (
            <div className="font-mono-tabular mt-1 text-[10px] text-muted/70">
              SINGLE-USER PROFILE
            </div>
          )}
        </div>
      </aside>

      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex md:hidden" role="dialog" aria-modal="true" aria-label="Navigation menu">
          <div
            className="fixed inset-0 bg-space/80"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <div className="relative flex w-64 max-w-[82vw] flex-col border-r border-hairline bg-navy">
            <div className="flex h-12 items-center justify-between border-b border-hairline px-4">
              <span className="font-display text-sm font-semibold tracking-wider text-primary">
                WAYPOINT
              </span>
              <button
                type="button"
                onClick={onCloseMobile}
                aria-label="Close navigation menu"
                className="inline-flex h-7 w-7 items-center justify-center rounded-[3px] border border-hairline text-muted hover:border-cyan/40 hover:text-cyan"
              >
                <CloseIcon />
              </button>
            </div>
            <nav className="flex-1 space-y-1 overflow-y-auto p-2">
              {NAV_ITEMS.map((item) => {
                const Icon = item.icon;
                const isActive = activeSection === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handlePick(item.id)}
                    aria-current={isActive ? "page" : undefined}
                    className={`relative flex w-full items-center gap-2.5 rounded-[3px] border px-3 py-2.5 text-left text-xs ${
                      isActive
                        ? "border-cyan/35 bg-panel text-primary"
                        : "border-transparent text-muted hover:border-hairline hover:bg-panel/60 hover:text-primary"
                    }`}
                  >
                    {isActive && (
                      <span
                        aria-hidden="true"
                        className="absolute bottom-1 left-0 top-1 w-0.5 bg-cyan"
                      />
                    )}
                    <Icon className={isActive ? "text-cyan" : "text-muted"} />
                    <span className="flex-1 font-medium">{item.label}</span>
                    {item.placeholder && (
                      <span className="font-mono-tabular text-[9px] uppercase tracking-[0.12em] text-muted/70">
                        STBY
                      </span>
                    )}
                  </button>
                );
              })}
            </nav>
          </div>
        </div>
      )}

      <nav
        aria-label="Mobile navigation"
        className="fixed bottom-0 left-0 right-0 z-40 grid grid-cols-4 border-t border-hairline bg-navy md:hidden"
      >
        {NAV_ITEMS.slice(0, 3).map((item) => {
          const Icon = item.icon;
          const isActive = activeSection === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => handlePick(item.id)}
              aria-current={isActive ? "page" : undefined}
              className={`flex flex-col items-center justify-center gap-1 py-2 text-[10px] ${
                isActive ? "text-cyan" : "text-muted"
              }`}
            >
              <Icon className="h-4 w-4" />
              <span className="font-mono-tabular uppercase tracking-[0.08em]">
                {item.shortLabel}
              </span>
            </button>
          );
        })}
        <button
          type="button"
          onClick={onOpenMobile}
          className="flex flex-col items-center justify-center gap-1 py-2 text-[10px] text-muted"
        >
          <MenuIcon className="h-4 w-4" />
          <span className="font-mono-tabular uppercase tracking-[0.08em]">More</span>
        </button>
      </nav>
    </>
  );
}
