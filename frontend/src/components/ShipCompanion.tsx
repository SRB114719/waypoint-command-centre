import { useState } from "react";
import { usePreferences } from "../contexts/PreferencesContext";
import { useWorkspace } from "../contexts/WorkspaceContext";
import { CloseIcon } from "./Icons";
import { PixelEmblem } from "./PixelEmblem";
import { ReticlePanel } from "./ReticlePanel";

export function ShipCompanion() {
  const { preferences } = usePreferences();
  const { linkState, profile, allMissions, lastCompletion } = useWorkspace();
  const [dismissed, setDismissed] = useState(false);

  if (!preferences.companionEnabled || dismissed) {
    return null;
  }

  const pendingCount = allMissions.filter((m) => m.status !== "completed").length;

  let statusLine = "All stations standing by.";
  if (linkState === "offline") {
    statusLine = "Uplink offline. Check local FastAPI service.";
  } else if (lastCompletion) {
    if (lastCompletion.newlyUnlockedAchievements.length > 0) {
      statusLine = `Commendation unlocked: ${lastCompletion.newlyUnlockedAchievements[0]}.`;
    } else if (lastCompletion.alreadyAwarded) {
      statusLine = "Duplicate completion blocked cleanly (+0 XP).";
    } else {
      statusLine = `+${lastCompletion.xpDelta} XP logged to authoritative ledger.`;
    }
  } else if (pendingCount > 0) {
    statusLine = `${pendingCount} mission${pendingCount === 1 ? "" : "s"} queued for execution.`;
  } else if (profile && profile.completed_missions > 0) {
    statusLine = `Queue clear. Current streak: ${profile.current_streak}d.`;
  }

  return (
    <aside
      aria-label="Ship Companion"
      className="fixed bottom-16 right-4 z-30 w-64 md:bottom-5"
    >
      <ReticlePanel
        variant="holographic"
        accent="cyan"
        className="flex items-start gap-2.5 px-3 py-2.5 shadow-hud-cyan"
      >
        <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-[2px] border border-cyan/35 bg-navy">
          <PixelEmblem variant="beacon" size={18} />
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex items-center justify-between gap-2">
            <span className="font-mono-tabular text-[9px] uppercase tracking-[0.16em] text-cyan">
              WPT-AI // {profile?.callsign ?? "Commander"}
            </span>
            <button
              type="button"
              onClick={() => setDismissed(true)}
              aria-label="Dismiss Ship Companion"
              className="text-muted hover:text-primary"
            >
              <CloseIcon className="h-3 w-3" />
            </button>
          </div>
          <p className="mt-0.5 text-[11px] leading-snug text-primary/90">
            {statusLine}
          </p>
        </div>
      </ReticlePanel>
    </aside>
  );
}
