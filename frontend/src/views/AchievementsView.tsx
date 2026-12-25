import { AsciiHeaderStrip } from "../components/AsciiHeaderStrip";
import { PixelEmblem, type PixelEmblemVariant } from "../components/PixelEmblem";
import { ReticlePanel } from "../components/ReticlePanel";
import { useWorkspace } from "../contexts/WorkspaceContext";
import { formatShortTimestamp } from "../lib/format";

const RANK_LADDER: ReadonlyArray<{ minLevel: number; label: string }> = [
  { minLevel: 1, label: "Ensign" },
  { minLevel: 3, label: "Navigator" },
  { minLevel: 5, label: "Flight Commander" },
  { minLevel: 10, label: "Station Director" },
  { minLevel: 15, label: "Orbital Architect" },
];

function badgeVariantFor(category: string): PixelEmblemVariant {
  switch (category) {
    case "streaks":
      return "beacon";
    case "operations":
      return "orbital";
    case "progression":
      return "rank";
    default:
      return "shield";
  }
}

export function AchievementsView() {
  const { profile, achievements } = useWorkspace();

  const level = profile?.level ?? 1;
  const totalXp = profile?.total_xp ?? 0;
  const currentStreak = profile?.current_streak ?? 0;
  const longestStreak = profile?.longest_streak ?? 0;
  const unlockedCount = achievements.filter((a) => a.unlocked).length;

  return (
    <div className="space-y-6">
      <ReticlePanel variant="holographic" accent="violet" className="p-5 sm:p-6">
        <AsciiHeaderStrip
          code="SEC-05"
          label="EXPEDITION RECORDS"
          status={`${unlockedCount}/${achievements.length} UNLOCKED`}
          accent="violet"
          className="mb-4"
        />

        <div className="grid gap-5 lg:grid-cols-12">
          <div className="lg:col-span-7">
            <h2 className="font-display text-2xl font-semibold text-primary">
              Achievements
            </h2>
            <p className="mt-1 max-w-xl text-sm text-muted">
              Authoritative commendations evaluated strictly on the backend and locked
              idempotently via database unique constraints.
            </p>
            <div className="mt-4 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
              <div className="rounded-[3px] border border-hairline bg-navy/80 px-3 py-2.5">
                <div className="font-mono-tabular text-[9px] uppercase tracking-[0.14em] text-muted">
                  Unlocked
                </div>
                <div className="font-mono-tabular mt-1 text-xl font-semibold text-lavender">
                  {unlockedCount}
                  <span className="ml-1 text-xs font-normal text-muted">
                    /{achievements.length}
                  </span>
                </div>
              </div>
              <div className="rounded-[3px] border border-hairline bg-navy/80 px-3 py-2.5">
                <div className="font-mono-tabular text-[9px] uppercase tracking-[0.14em] text-muted">
                  Current Streak
                </div>
                <div className="font-mono-tabular mt-1 text-xl font-semibold text-cyan">
                  {currentStreak}d
                </div>
              </div>
              <div className="rounded-[3px] border border-hairline bg-navy/80 px-3 py-2.5">
                <div className="font-mono-tabular text-[9px] uppercase tracking-[0.14em] text-muted">
                  Longest Streak
                </div>
                <div className="font-mono-tabular mt-1 text-xl font-semibold text-primary">
                  {longestStreak}d
                </div>
              </div>
              <div className="rounded-[3px] border border-hairline bg-navy/80 px-3 py-2.5">
                <div className="font-mono-tabular text-[9px] uppercase tracking-[0.14em] text-muted">
                  Total XP
                </div>
                <div className="font-mono-tabular mt-1 text-xl font-semibold text-cyan">
                  {totalXp}
                </div>
              </div>
            </div>
          </div>

          <div className="rounded-[4px] border border-violet/40 bg-navy/85 p-4 lg:col-span-5">
            <div className="font-mono-tabular mb-2.5 text-[10px] uppercase tracking-[0.16em] text-lavender">
              Rank Ladder
            </div>
            <ul className="space-y-1.5 font-mono-tabular text-[11px]">
              {RANK_LADDER.map((tier) => {
                const reached = level >= tier.minLevel;
                return (
                  <li
                    key={tier.label}
                    className={`flex items-center justify-between rounded-[2px] border px-2.5 py-1.5 ${
                      reached
                        ? "border-violet/45 bg-violet/15 text-primary"
                        : "border-hairline bg-panel/40 text-muted/65"
                    }`}
                  >
                    <span>{tier.label}</span>
                    <span className={reached ? "text-cyan" : "text-muted/60"}>
                      LVL {String(tier.minLevel).padStart(2, "0")}+
                    </span>
                  </li>
                );
              })}
            </ul>
          </div>
        </div>
      </ReticlePanel>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {achievements.map((record) => (
          <ReticlePanel
            key={record.code}
            as="article"
            variant={record.unlocked ? "telemetry" : "inset"}
            accent={record.unlocked ? "lavender" : "muted"}
            className="flex flex-col p-4"
          >
            <div className="flex items-start justify-between gap-3">
              <div
                className={`flex h-11 w-11 items-center justify-center rounded-[3px] border ${
                  record.unlocked
                    ? "border-lavender/50 bg-violet/15"
                    : "border-hairline bg-panel/40 opacity-40"
                }`}
              >
                <PixelEmblem
                  variant={badgeVariantFor(record.category)}
                  size={24}
                  className={record.unlocked ? "" : "grayscale"}
                />
              </div>
              <span
                className={`rounded-[2px] border px-1.5 py-0.5 font-mono-tabular text-[9px] uppercase tracking-[0.12em] ${
                  record.unlocked
                    ? "border-cyan/40 bg-cyan/10 text-cyan"
                    : "border-hairline bg-navy text-muted"
                }`}
              >
                {record.unlocked ? "Unlocked" : "Locked"}
              </span>
            </div>

            <div className="mt-3">
              <div className="font-mono-tabular text-[9px] uppercase tracking-[0.14em] text-muted">
                {record.category} // {record.code}
              </div>
              <h3
                className={`font-display mt-1 text-base font-semibold ${
                  record.unlocked ? "text-primary" : "text-muted"
                }`}
              >
                {record.title}
              </h3>
              <p className="mt-1 text-xs leading-relaxed text-muted">
                {record.description}
              </p>
            </div>

            <div className="mt-4 border-t border-hairline pt-2.5 font-mono-tabular text-[10px] text-muted">
              {record.unlocked
                ? `RECORDED ${formatShortTimestamp(record.unlocked_at)}`
                : "AWAITING QUALIFICATION"}
            </div>
          </ReticlePanel>
        ))}
      </div>
    </div>
  );
}
