import type { ReactNode } from "react";

interface ReticlePanelProps {
  children: ReactNode;
  className?: string;
  as?: "section" | "div" | "article";
}

export function ReticlePanel({
  children,
  className = "",
  as: Tag = "section",
}: ReticlePanelProps) {
  return (
    <Tag className={`reticle-panel ${className}`}>
      <span
        aria-hidden="true"
        className="pointer-events-none absolute -left-px -top-px h-2 w-2 border-l border-t border-cyan/70"
      />
      <span
        aria-hidden="true"
        className="pointer-events-none absolute -right-px -top-px h-2 w-2 border-r border-t border-cyan/70"
      />
      <span
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-px -left-px h-2 w-2 border-b border-l border-cyan/70"
      />
      <span
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-px -right-px h-2 w-2 border-b border-r border-cyan/70"
      />
      {children}
    </Tag>
  );
}
