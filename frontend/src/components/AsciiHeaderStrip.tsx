type StripAccent = "cyan" | "violet" | "lavender" | "muted";

interface AsciiHeaderStripProps {
  code: string;
  label: string;
  status?: string;
  accent?: StripAccent;
  className?: string;
}

const TEXT_COLORS: Record<StripAccent, string> = {
  cyan: "text-cyan",
  violet: "text-violet",
  lavender: "text-lavender",
  muted: "text-muted",
};

export function AsciiHeaderStrip({
  code,
  label,
  status,
  accent = "cyan",
  className = "",
}: AsciiHeaderStripProps) {
  return (
    <div className={`ascii-strip min-w-0 ${className}`}>
      <span className={`shrink-0 ${TEXT_COLORS[accent]}`}>┌─ {code}</span>
      <span className="shrink-0 text-primary/80">{label}</span>
      <span
        aria-hidden="true"
        className="h-px min-w-[1.5rem] flex-1 bg-[rgba(137,146,181,0.18)]"
      />
      {status && (
        <span className="hidden shrink-0 text-muted sm:inline">[{status}]</span>
      )}
      <span aria-hidden="true" className="shrink-0 text-muted/60">
        ─┐
      </span>
    </div>
  );
}
