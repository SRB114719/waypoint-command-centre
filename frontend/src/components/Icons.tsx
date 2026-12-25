interface IconProps {
  className?: string;
}

const baseProps = {
  width: 16,
  height: 16,
  viewBox: "0 0 16 16",
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 1.5,
  strokeLinecap: "round" as const,
  strokeLinejoin: "round" as const,
  "aria-hidden": true,
};

export function CommandDeckIcon({ className }: IconProps) {
  return (
    <svg {...baseProps} className={className}>
      <rect x="2" y="2" width="5" height="5" rx="1" />
      <rect x="9" y="2" width="5" height="3.5" rx="1" />
      <rect x="9" y="7.5" width="5" height="6.5" rx="1" />
      <rect x="2" y="9" width="5" height="5" rx="1" />
    </svg>
  );
}

export function MissionsIcon({ className }: IconProps) {
  return (
    <svg {...baseProps} className={className}>
      <path d="M3 4.5h10M3 8h10M3 11.5h6" />
      <circle cx="12" cy="11.5" r="1.5" />
    </svg>
  );
}

export function GalaxyIcon({ className }: IconProps) {
  return (
    <svg {...baseProps} className={className}>
      <circle cx="8" cy="8" r="2.2" />
      <ellipse cx="8" cy="8" rx="6" ry="2.6" transform="rotate(-24 8 8)" />
      <circle cx="12.8" cy="5.8" r="0.8" fill="currentColor" stroke="none" />
    </svg>
  );
}

export function ResearchIcon({ className }: IconProps) {
  return (
    <svg {...baseProps} className={className}>
      <path d="M6 2.5h4M6.5 2.5v3.5L3.3 12a1 1 0 0 0 .9 1.5h7.6a1 1 0 0 0 .9-1.5L9.5 6V2.5" />
      <path d="M5 10h6" />
    </svg>
  );
}

export function AchievementsIcon({ className }: IconProps) {
  return (
    <svg {...baseProps} className={className}>
      <circle cx="8" cy="6.2" r="3.5" />
      <path d="M6 9.2L5 14l3-1.6L11 14l-1-4.8" />
    </svg>
  );
}

export function LogsIcon({ className }: IconProps) {
  return (
    <svg {...baseProps} className={className}>
      <path d="M3.5 3.5h9a1 1 0 0 1 1 1v7a1 1 0 0 1-1 1h-9a1 1 0 0 1-1-1v-7a1 1 0 0 1 1-1Z" />
      <path d="M5.2 6.5l1.6 1.5-1.6 1.5M8.2 9.5h2.6" />
    </svg>
  );
}

export function SettingsIcon({ className }: IconProps) {
  return (
    <svg {...baseProps} className={className}>
      <circle cx="8" cy="8" r="2.2" />
      <path d="M8 2v1.6M8 12.4V14M2 8h1.6M12.4 8H14M3.8 3.8l1.1 1.1M11.1 11.1l1.1 1.1M12.2 3.8l-1.1 1.1M4.9 11.1l-1.1 1.1" />
    </svg>
  );
}

export function MenuIcon({ className }: IconProps) {
  return (
    <svg {...baseProps} className={className}>
      <path d="M2.5 4.5h11M2.5 8h11M2.5 11.5h11" />
    </svg>
  );
}

export function CloseIcon({ className }: IconProps) {
  return (
    <svg {...baseProps} className={className}>
      <path d="M3.5 3.5l9 9M12.5 3.5l-9 9" />
    </svg>
  );
}

export function CollapseIcon({ className }: IconProps) {
  return (
    <svg {...baseProps} className={className}>
      <path d="M9.5 3.5L5 8l4.5 4.5" />
    </svg>
  );
}

export function CheckIcon({ className }: IconProps) {
  return (
    <svg {...baseProps} className={className}>
      <path d="M3.2 8.4l3 3 6.6-6.8" />
    </svg>
  );
}

export function PlusIcon({ className }: IconProps) {
  return (
    <svg {...baseProps} className={className}>
      <path d="M8 3.2v9.6M3.2 8h9.6" />
    </svg>
  );
}

export function RefreshIcon({ className }: IconProps) {
  return (
    <svg {...baseProps} className={className}>
      <path d="M13 8a5 5 0 1 1-1.3-3.4" />
      <path d="M13 2.8v2.6h-2.6" />
    </svg>
  );
}

export function EditIcon({ className }: IconProps) {
  return (
    <svg {...baseProps} className={className}>
      <path d="M10.9 2.7l2.4 2.4-7.8 7.8H3.1v-2.4l7.8-7.8Z" />
      <path d="M9.4 4.2l2.4 2.4" />
    </svg>
  );
}

export function TrashIcon({ className }: IconProps) {
  return (
    <svg {...baseProps} className={className}>
      <path d="M2.8 4.4h10.4M6 4.4V2.9h4v1.5" />
      <path d="M4.2 4.4l.6 8.4a1 1 0 0 0 1 .9h4.4a1 1 0 0 0 1-.9l.6-8.4" />
      <path d="M6.7 7v4.1M9.3 7v4.1" />
    </svg>
  );
}

export function CommsIcon({ className }: IconProps) {
  return (
    <svg {...baseProps} className={className}>
      <path d="M8 13V8" />
      <circle cx="8" cy="7" r="1.2" />
      <path d="M5.1 9.6a4 4 0 0 1 0-5.2M10.9 4.4a4 4 0 0 1 0 5.2" />
      <path d="M3 11.4a6.6 6.6 0 0 1 0-8.8M13 2.6a6.6 6.6 0 0 1 0 8.8" />
    </svg>
  );
}

export function DiagnosticsIcon({ className }: IconProps) {
  return (
    <svg {...baseProps} className={className}>
      <path d="M2 8.5h2.5l1.6-4 2.4 7 1.7-4.5 1.1 1.5H14" />
      <rect x="1.5" y="2.2" width="13" height="11.6" rx="1.2" opacity="0.45" />
    </svg>
  );
}

export function SearchIcon({ className }: IconProps) {
  return (
    <svg {...baseProps} className={className}>
      <circle cx="7.2" cy="7.2" r="4.2" />
      <path d="M10.4 10.4l3 3" />
    </svg>
  );
}

export function VolumeIcon({ className }: IconProps) {
  return (
    <svg {...baseProps} className={className}>
      <path d="M2.5 6.2h2.4l3-2.6v8.8l-3-2.6H2.5V6.2Z" />
      <path d="M10.3 5.7a3.2 3.2 0 0 1 0 4.6M12.2 3.9a5.8 5.8 0 0 1 0 8.2" />
    </svg>
  );
}

export function VolumeMuteIcon({ className }: IconProps) {
  return (
    <svg {...baseProps} className={className}>
      <path d="M2.5 6.2h2.4l3-2.6v8.8l-3-2.6H2.5V6.2Z" />
      <path d="M10.5 6l3 4M13.5 6l-3 4" />
    </svg>
  );
}

export function MotionIcon({ className }: IconProps) {
  return (
    <svg {...baseProps} className={className}>
      <path d="M2.5 8h2.5M6.5 8h7" />
      <path d="M4 5l-1.5 3L4 11" opacity="0.55" />
      <circle cx="10.5" cy="8" r="2" />
    </svg>
  );
}

export function PowerIcon({ className }: IconProps) {
  return (
    <svg {...baseProps} className={className}>
      <path d="M8 2.4v5" />
      <path d="M4.8 4.4a5 5 0 1 0 6.4 0" />
    </svg>
  );
}

export function CommandIcon({ className }: IconProps) {
  return (
    <svg {...baseProps} className={className}>
      <path d="M5.5 6V4.5a1.5 1.5 0 1 0-1.5 1.5h8a1.5 1.5 0 1 0-1.5-1.5V11.5a1.5 1.5 0 1 0 1.5-1.5H4a1.5 1.5 0 1 0 1.5 1.5V6Z" />
    </svg>
  );
}
