import { useState } from "react";
import { AsciiHeaderStrip } from "../components/AsciiHeaderStrip";
import { RefreshIcon } from "../components/Icons";
import { ReticlePanel } from "../components/ReticlePanel";
import { useWorkspace } from "../contexts/WorkspaceContext";
import type { ActivityKind } from "../lib/api";
import { formatShortTimestamp } from "../lib/format";

const KIND_FILTERS: ReadonlyArray<{ id: ActivityKind | "all"; label: string }> = [
  { id: "all", label: "All Events" },
  { id: "xp_award", label: "XP Ledger" },
  { id: "mission_completed", label: "Missions" },
  { id: "achievement_unlocked", label: "Achievements" },
];

function kindBadge(kind: ActivityKind): { label: string; className: string } {
  switch (kind) {
    case "xp_award":
      return {
        label: "XP",
        className: "border-cyan/40 bg-cyan/10 text-cyan",
      };
    case "mission_completed":
      return {
        label: "MSN",
        className: "border-violet/45 bg-violet/15 text-primary",
      };
    case "achievement_unlocked":
      return {
        label: "ACH",
        className: "border-lavender/45 bg-lavender/15 text-lavender",
      };
  }
}

export function ActivityLogsView() {
  const { activity, refreshActivity } = useWorkspace();
  const [kindFilter, setKindFilter] = useState<ActivityKind | "all">("all");
  const [busy, setBusy] = useState(false);

  const handleFilter = async (next: ActivityKind | "all") => {
    setKindFilter(next);
    setBusy(true);
    try {
      await refreshActivity(next);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-5">
      <ReticlePanel variant="holographic" accent="cyan" className="p-5 sm:p-6">
        <AsciiHeaderStrip
          code="SEC-07"
          label="AUDIT TELEMETRY STREAM"
          status={`${activity.length} EVENTS`}
          accent="cyan"
          className="mb-3"
        />
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h2 className="font-display text-2xl font-semibold text-primary">
              Activity Logs
            </h2>
            <p className="mt-1 max-w-2xl text-sm text-muted">
              Chronological server-authoritative stream combining XP transactions,
              completed missions, and achievement unlocks.
            </p>
          </div>
          <button
            type="button"
            disabled={busy}
            onClick={() => {
              void handleFilter(kindFilter);
            }}
            className="cmd-btn cmd-btn-ghost"
          >
            <RefreshIcon className="h-3.5 w-3.5" />
            <span>{busy ? "Syncing" : "Refresh"}</span>
          </button>
        </div>

        <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-hairline pt-3.5">
          {KIND_FILTERS.map((option) => (
            <button
              key={option.id}
              type="button"
              onClick={() => {
                void handleFilter(option.id);
              }}
              className={`cmd-btn ${
                kindFilter === option.id ? "cmd-btn-cyan" : "cmd-btn-ghost"
              }`}
            >
              {option.label}
            </button>
          ))}
        </div>
      </ReticlePanel>

      <ReticlePanel variant="telemetry" scanlines className="p-4 sm:p-5">
        <div className="mb-3 flex items-center justify-between border-b border-hairline pb-2 font-mono-tabular text-[10px] uppercase tracking-[0.14em] text-muted">
          <span>[TIMESTAMP] // [TYPE] // [EVENT]</span>
          <span>DESC</span>
        </div>

        {activity.length === 0 ? (
          <p className="py-10 text-center font-mono-tabular text-xs text-muted">
            {busy ? "Polling telemetry ledger..." : "No activity records yet."}
          </p>
        ) : (
          <ul className="divide-y divide-[rgba(137,146,181,0.12)] font-mono-tabular text-xs">
            {activity.map((entry) => {
              const badge = kindBadge(entry.kind);
              return (
                <li
                  key={entry.id}
                  className="flex flex-wrap items-center justify-between gap-3 py-2.5"
                >
                  <div className="flex min-w-0 flex-1 flex-wrap items-center gap-2.5">
                    <span className="w-24 shrink-0 text-[11px] text-muted">
                      {formatShortTimestamp(entry.timestamp)}
                    </span>
                    <span
                      className={`w-10 shrink-0 rounded-[2px] border py-0.5 text-center text-[9px] uppercase tracking-[0.1em] ${badge.className}`}
                    >
                      {badge.label}
                    </span>
                    <div className="min-w-0 flex-1">
                      <span className="text-primary">{entry.title}</span>
                      <span className="ml-2 text-[11px] text-muted">
                        // {entry.detail}
                      </span>
                    </div>
                  </div>
                  {entry.xp_delta !== null && (
                    <span className="shrink-0 text-cyan">+{entry.xp_delta} XP</span>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </ReticlePanel>
    </div>
  );
}
