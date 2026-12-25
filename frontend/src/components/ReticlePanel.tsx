import type { ReactNode } from "react";

export type ReticleVariant = "default" | "holographic" | "telemetry" | "inset";
export type ReticleAccent = "cyan" | "violet" | "lavender" | "muted";

interface ReticlePanelProps {
  children: ReactNode;
  className?: string;
  as?: "section" | "div" | "article";
  variant?: ReticleVariant;
  accent?: ReticleAccent;
  scanlines?: boolean;
}

const BRACKET_COLORS: Record<ReticleAccent, string> = {
  cyan: "border-cyan/70",
  violet: "border-violet/75",
  lavender: "border-lavender/70",
  muted: "border-muted/45",
};

const VARIANT_CLASSES: Record<ReticleVariant, string> = {
  default: "",
  holographic: "reticle-panel--holographic",
  telemetry: "reticle-panel--telemetry",
  inset: "reticle-panel--inset",
};

const ACCENT_CLASSES: Record<ReticleAccent, string> = {
  cyan: "",
  violet: "reticle-panel--violet",
  lavender: "reticle-panel--lavender",
  muted: "reticle-panel--muted",
};

export function ReticlePanel({
  children,
  className = "",
  as: Tag = "section",
  variant = "default",
  accent = "cyan",
  scanlines = false,
}: ReticlePanelProps) {
  const bracketColor = BRACKET_COLORS[accent];
  const scanlineClass =
    scanlines || variant === "telemetry" ? "reticle-panel--scanlines" : "";

  return (
    <Tag
      className={`reticle-panel ${VARIANT_CLASSES[variant]} ${ACCENT_CLASSES[accent]} ${scanlineClass} ${className}`}
    >
      <span
        aria-hidden="true"
        className={`pointer-events-none absolute -left-px -top-px h-2 w-2 border-l border-t ${bracketColor}`}
      />
      <span
        aria-hidden="true"
        className={`pointer-events-none absolute -right-px -top-px h-2 w-2 border-r border-t ${bracketColor}`}
      />
      <span
        aria-hidden="true"
        className={`pointer-events-none absolute -bottom-px -left-px h-2 w-2 border-b border-l ${bracketColor}`}
      />
      <span
        aria-hidden="true"
        className={`pointer-events-none absolute -bottom-px -right-px h-2 w-2 border-b border-r ${bracketColor}`}
      />
      {children}
    </Tag>
  );
}
