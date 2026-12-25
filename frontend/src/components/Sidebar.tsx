import { NavLink } from "react-router-dom";
import { usePreferences } from "../contexts/PreferencesContext";
import { useSound } from "../contexts/SoundContext";
import { SECTORS } from "../lib/sectors";
import { CloseIcon, CollapseIcon, MenuIcon, SearchIcon } from "./Icons";
import { PixelEmblem } from "./PixelEmblem";

interface SidebarProps {
  collapsed: boolean;
  mobileOpen: boolean;
  onToggleCollapse: () => void;
  onOpenMobile: () => void;
  onCloseMobile: () => void;
  onOpenPalette: () => void;
}

export function Sidebar({
  collapsed,
  mobileOpen,
  onToggleCollapse,
  onOpenMobile,
  onCloseMobile,
  onOpenPalette,
}: SidebarProps) {
  const { play } = useSound();
  const { preferences } = usePreferences();

  const handleNavClick = () => {
    play("nav");
    onCloseMobile();
  };

  return (
    <>
      <aside
        aria-label="Primary navigation"
        className={`relative z-20 hidden shrink-0 flex-col border-r border-hairline bg-navy/90 backdrop-blur-md transition-[width] duration-150 md:flex ${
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
              <PixelEmblem variant="orbital" size={16} />
              <span className="font-mono-tabular truncate text-[11px] font-medium uppercase tracking-[0.18em] text-primary/90">
                WPT // OS
              </span>
            </div>
          )}
          <button
            type="button"
            onClick={() => {
              play("click");
              onToggleCollapse();
            }}
            title={collapsed ? "Expand sidebar" : "Collapse sidebar"}
            aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
            className="inline-flex h-7 w-7 items-center justify-center rounded-[3px] border border-hairline text-muted transition-colors hover:border-cyan/40 hover:text-cyan"
          >
            <CollapseIcon
              className={`transition-transform duration-150 ${collapsed ? "rotate-180" : ""}`}
            />
          </button>
        </div>

        <nav className="flex-1 space-y-1 overflow-y-auto p-2">
          {SECTORS.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.id}
                to={item.path}
                end={item.path === "/"}
                title={collapsed ? item.label : undefined}
                onClick={handleNavClick}
                className={({ isActive }) =>
                  `group relative flex w-full items-center gap-2.5 rounded-[3px] border px-2.5 py-2 text-left text-xs transition-colors ${
                    isActive
                      ? "border-cyan/35 bg-panel text-primary shadow-hud-cyan"
                      : "border-transparent text-muted hover:border-hairline hover:bg-panel/60 hover:text-primary"
                  } ${collapsed ? "justify-center" : ""}`
                }
              >
                {({ isActive }) => (
                  <>
                    {isActive && (
                      <span
                        aria-hidden="true"
                        className="absolute bottom-1 left-0 top-1 w-0.5 bg-cyan"
                      />
                    )}
                    <Icon
                      className={`shrink-0 ${
                        isActive
                          ? "text-cyan"
                          : "text-muted group-hover:text-primary"
                      }`}
                    />
                    {!collapsed && (
                      <>
                        <span className="flex-1 truncate font-medium">
                          {item.label}
                        </span>
                        {item.placeholder ? (
                          <span className="font-mono-tabular text-[9px] uppercase tracking-[0.12em] text-muted/70">
                            STBY
                          </span>
                        ) : (
                          <span className="font-mono-tabular text-[10px] text-cyan/75">
                            {item.code}
                          </span>
                        )}
                      </>
                    )}
                  </>
                )}
              </NavLink>
            );
          })}
        </nav>

        <div className="space-y-2 border-t border-hairline p-2.5">
          <button
            type="button"
            onClick={() => {
              play("click");
              onOpenPalette();
            }}
            title="Open Command Palette (Ctrl/Cmd+K)"
            className={`flex w-full items-center gap-2 rounded-[3px] border border-hairline bg-panel/60 px-2.5 py-1.5 font-mono-tabular text-[10px] uppercase tracking-[0.12em] text-muted transition-colors hover:border-cyan/40 hover:text-primary ${
              collapsed ? "justify-center px-0" : ""
            }`}
          >
            <SearchIcon className="h-3.5 w-3.5 shrink-0 text-cyan" />
            {!collapsed && (
              <>
                <span className="flex-1 text-left">Palette</span>
                <span className="text-muted/75">⌘K</span>
              </>
            )}
          </button>

          <div className={`px-1 ${collapsed ? "text-center" : ""}`}>
            <div className="font-mono-tabular text-[10px] uppercase tracking-[0.14em] text-muted">
              {collapsed ? "WPT" : "NODE // LOCAL-01"}
            </div>
            {!collapsed && (
              <div className="font-mono-tabular mt-0.5 flex items-center justify-between text-[9px] uppercase tracking-[0.12em] text-muted/70">
                <span>RENDER</span>
                <span className="text-cyan">{preferences.renderMode}</span>
              </div>
            )}
          </div>
        </div>
      </aside>

      {mobileOpen && (
        <div
          className="fixed inset-0 z-50 flex md:hidden"
          role="dialog"
          aria-modal="true"
          aria-label="Navigation menu"
        >
          <div
            className="fixed inset-0 bg-space/80 backdrop-blur-sm"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <div className="relative flex w-64 max-w-[82vw] flex-col border-r border-hairline bg-navy">
            <div className="flex h-12 items-center justify-between border-b border-hairline px-4">
              <div className="flex items-center gap-2">
                <PixelEmblem variant="orbital" size={16} />
                <span className="font-display text-sm font-semibold tracking-wider text-primary">
                  WAYPOINT
                </span>
              </div>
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
              {SECTORS.map((item) => {
                const Icon = item.icon;
                return (
                  <NavLink
                    key={item.id}
                    to={item.path}
                    end={item.path === "/"}
                    onClick={handleNavClick}
                    className={({ isActive }) =>
                      `relative flex w-full items-center gap-2.5 rounded-[3px] border px-3 py-2.5 text-left text-xs ${
                        isActive
                          ? "border-cyan/35 bg-panel text-primary"
                          : "border-transparent text-muted hover:border-hairline hover:bg-panel/60 hover:text-primary"
                      }`
                    }
                  >
                    {({ isActive }) => (
                      <>
                        {isActive && (
                          <span
                            aria-hidden="true"
                            className="absolute bottom-1 left-0 top-1 w-0.5 bg-cyan"
                          />
                        )}
                        <Icon className={isActive ? "text-cyan" : "text-muted"} />
                        <span className="flex-1 font-medium">{item.label}</span>
                        {item.placeholder ? (
                          <span className="font-mono-tabular text-[9px] uppercase tracking-[0.12em] text-muted/70">
                            STBY
                          </span>
                        ) : (
                          <span className="font-mono-tabular text-[10px] text-cyan/75">
                            {item.code}
                          </span>
                        )}
                      </>
                    )}
                  </NavLink>
                );
              })}
            </nav>
            <div className="border-t border-hairline p-2.5">
              <button
                type="button"
                onClick={() => {
                  play("click");
                  onCloseMobile();
                  onOpenPalette();
                }}
                className="cmd-btn cmd-btn-cyan w-full"
              >
                <SearchIcon className="h-3.5 w-3.5" />
                <span>Command Palette</span>
              </button>
            </div>
          </div>
        </div>
      )}

      <nav
        aria-label="Mobile navigation"
        className="fixed bottom-0 left-0 right-0 z-40 grid grid-cols-4 border-t border-hairline bg-navy/95 backdrop-blur-md md:hidden"
      >
        {SECTORS.slice(0, 3).map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.id}
              to={item.path}
              end={item.path === "/"}
              onClick={handleNavClick}
              className={({ isActive }) =>
                `flex flex-col items-center justify-center gap-1 py-2 text-[10px] ${
                  isActive ? "text-cyan" : "text-muted"
                }`
              }
            >
              <Icon className="h-4 w-4" />
              <span className="font-mono-tabular uppercase tracking-[0.08em]">
                {item.shortLabel}
              </span>
            </NavLink>
          );
        })}
        <button
          type="button"
          onClick={() => {
            play("click");
            onOpenMobile();
          }}
          className="flex flex-col items-center justify-center gap-1 py-2 text-[10px] text-muted"
        >
          <MenuIcon className="h-4 w-4" />
          <span className="font-mono-tabular uppercase tracking-[0.08em]">More</span>
        </button>
      </nav>
    </>
  );
}
