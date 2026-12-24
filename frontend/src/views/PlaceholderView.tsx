import { ReticlePanel } from "../components/ReticlePanel";

interface PlaceholderViewProps {
  code: string;
  title: string;
  milestone: string;
  summary: string;
  plannedItems: string[];
  onReturnToDeck: () => void;
}

export function PlaceholderView({
  code,
  title,
  milestone,
  summary,
  plannedItems,
  onReturnToDeck,
}: PlaceholderViewProps) {
  return (
    <ReticlePanel className="max-w-3xl p-6">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-hairline pb-3">
        <div>
          <div className="font-mono-tabular text-[10px] uppercase tracking-[0.18em] text-lavender">
            Sector {code} // Module Standby
          </div>
          <h2 className="font-display mt-1 text-xl font-semibold text-primary">
            {title}
          </h2>
        </div>
        <span className="font-mono-tabular rounded-[2px] border border-hairline bg-navy px-2 py-0.5 text-[10px] uppercase tracking-[0.14em] text-muted">
          {milestone}
        </span>
      </div>

      <p className="mt-4 text-sm leading-relaxed text-muted">{summary}</p>

      <div className="mt-5 border-t border-hairline pt-4">
        <div className="font-mono-tabular mb-2.5 text-[10px] uppercase tracking-[0.16em] text-cyan">
          Queued Capabilities
        </div>
        <ul className="space-y-1.5 font-mono-tabular text-xs text-muted">
          {plannedItems.map((item) => (
            <li key={item} className="flex items-start gap-2">
              <span className="text-cyan">›</span>
              <span>{item}</span>
            </li>
          ))}
        </ul>
      </div>

      <div className="mt-6">
        <button
          type="button"
          onClick={onReturnToDeck}
          className="cmd-btn cmd-btn-cyan"
        >
          Return to Command Deck
        </button>
      </div>
    </ReticlePanel>
  );
}
