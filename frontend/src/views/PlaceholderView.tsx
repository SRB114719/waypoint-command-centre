import { useNavigate } from "react-router-dom";
import { AsciiHeaderStrip } from "../components/AsciiHeaderStrip";
import { ReticlePanel } from "../components/ReticlePanel";

interface PlaceholderViewProps {
  code: string;
  title: string;
  milestone: string;
  summary: string;
  plannedItems: string[];
}

export function PlaceholderView({
  code,
  title,
  milestone,
  summary,
  plannedItems,
}: PlaceholderViewProps) {
  const navigate = useNavigate();

  return (
    <ReticlePanel variant="telemetry" accent="lavender" className="max-w-3xl p-6">
      <AsciiHeaderStrip
        code={`SEC-${code}`}
        label="MODULE STANDBY"
        status={milestone}
        accent="lavender"
        className="mb-4"
      />

      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-hairline pb-3">
        <h2 className="font-display text-xl font-semibold text-primary">{title}</h2>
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
          onClick={() => navigate("/")}
          className="cmd-btn cmd-btn-cyan"
        >
          Return to Command Deck
        </button>
      </div>
    </ReticlePanel>
  );
}
