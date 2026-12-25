import type { ComponentType } from "react";
import {
  AchievementsIcon,
  CommandDeckIcon,
  CommsIcon,
  DiagnosticsIcon,
  GalaxyIcon,
  LogsIcon,
  MissionsIcon,
  ResearchIcon,
  SettingsIcon,
} from "../components/Icons";

export type SectorId =
  | "command-deck"
  | "missions"
  | "galaxy-map"
  | "research-lab"
  | "achievements"
  | "comms-array"
  | "activity-logs"
  | "system-diagnostics"
  | "system-settings";

export interface SectorMeta {
  id: SectorId;
  path: string;
  code: string;
  coords: string;
  label: string;
  shortLabel: string;
  placeholder: boolean;
  icon: ComponentType<{ className?: string }>;
  milestone?: string;
  summary?: string;
  plannedItems?: string[];
}

export const SECTORS: SectorMeta[] = [
  {
    id: "command-deck",
    path: "/",
    code: "01",
    coords: "RA 04h18m · +19°",
    label: "Command Deck",
    shortLabel: "Deck",
    placeholder: false,
    icon: CommandDeckIcon,
  },
  {
    id: "missions",
    path: "/missions",
    code: "02",
    coords: "RA 06h42m · +12°",
    label: "Mission Control",
    shortLabel: "Missions",
    placeholder: false,
    icon: MissionsIcon,
  },
  {
    id: "galaxy-map",
    path: "/galaxy",
    code: "03",
    coords: "RA 09h15m · -04°",
    label: "Galaxy Map",
    shortLabel: "Galaxy",
    placeholder: false,
    icon: GalaxyIcon,
  },
  {
    id: "research-lab",
    path: "/research",
    code: "04",
    coords: "RA 11h30m · +28°",
    label: "Research Lab",
    shortLabel: "Lab",
    placeholder: true,
    icon: ResearchIcon,
    milestone: "Phase 5",
    summary:
      "Structured engineering logbook and technical notes archive backed by the existing Note SQLAlchemy model and portable tags_json metadata.",
    plannedItems: [
      "Project-linked markdown research notes CRUD",
      "Tag matrix filtering backed by REST endpoints",
      "Cross-reference linking to active missions",
    ],
  },
  {
    id: "achievements",
    path: "/achievements",
    code: "05",
    coords: "RA 14h05m · +07°",
    label: "Achievements",
    shortLabel: "Awards",
    placeholder: true,
    icon: AchievementsIcon,
    milestone: "Phase 5",
    summary:
      "Backend-authoritative expedition records and commendations backed by the Achievement model with unique (user_id, code) unlock guarantees.",
    plannedItems: [
      "Server-computed unlock evaluation inside mission completion",
      "Streak ladder and pixel-art commendation badges",
      "Unlock history timestamps in tabular JetBrains Mono",
    ],
  },
  {
    id: "comms-array",
    path: "/comms",
    code: "06",
    coords: "RA 16h22m · -11°",
    label: "Communications Array",
    shortLabel: "Comms",
    placeholder: true,
    icon: CommsIcon,
    milestone: "Phase 6",
    summary:
      "Local tactical transmission and pinboard console backed by SQLite/PostgreSQL for commander briefings, operational links, and pinned dispatches.",
    plannedItems: [
      "Local dispatches table & REST CRUD endpoints",
      "Pinned operational notes and daily transmission feed",
      "Project-tagged reference links (no external sync required)",
    ],
  },
  {
    id: "activity-logs",
    path: "/logs",
    code: "07",
    coords: "RA 18h48m · +03°",
    label: "Activity Logs",
    shortLabel: "Logs",
    placeholder: true,
    icon: LogsIcon,
    milestone: "Phase 5",
    summary:
      "Immutable chronological audit stream combining mission completions and authoritative XpTransaction ledger entries.",
    plannedItems: [
      "Idempotent XP transaction audit feed",
      "Mission status transition timestamps",
      "Retro-futuristic ASCII/monospace telemetry stream",
    ],
  },
  {
    id: "system-diagnostics",
    path: "/diagnostics",
    code: "08",
    coords: "RA 21h14m · -18°",
    label: "System Diagnostics",
    shortLabel: "Diag",
    placeholder: true,
    icon: DiagnosticsIcon,
    milestone: "Phase 6",
    summary:
      "Hardware, API, and database diagnostics console displaying live latency probes, Alembic revision state, WebGL capability, and motion settings.",
    plannedItems: [
      "GET /api/v1/diagnostics (DB dialect, revision, row counts)",
      "API round-trip latency probe",
      "WebGL availability & render-mode status readout",
    ],
  },
  {
    id: "system-settings",
    path: "/settings",
    code: "09",
    coords: "RA 23h50m · +41°",
    label: "System Settings",
    shortLabel: "Settings",
    placeholder: true,
    icon: SettingsIcon,
    milestone: "Phase 6",
    summary:
      "Spacecraft calibration console for local profile identity, sound controls, reduced-motion override, 2D/3D render mode, boot replay, and companion toggle.",
    plannedItems: [
      "Local commander callsign & role via PATCH /api/v1/profile",
      "Sound mute/volume & motion override controls",
      "Render mode (Auto / 3D / 2D Fallback) & boot sequence replay",
    ],
  },
];

export function getSectorByPath(pathname: string): SectorMeta {
  if (pathname === "/") return SECTORS[0];
  return (
    SECTORS.find((sector) => sector.path !== "/" && pathname.startsWith(sector.path)) ??
    SECTORS[0]
  );
}
