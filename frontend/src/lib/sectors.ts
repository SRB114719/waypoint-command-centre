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
    placeholder: false,
    icon: ResearchIcon,
  },
  {
    id: "achievements",
    path: "/achievements",
    code: "05",
    coords: "RA 14h05m · +07°",
    label: "Achievements",
    shortLabel: "Awards",
    placeholder: false,
    icon: AchievementsIcon,
  },
  {
    id: "comms-array",
    path: "/comms",
    code: "06",
    coords: "RA 16h22m · -11°",
    label: "Communications Array",
    shortLabel: "Comms",
    placeholder: false,
    icon: CommsIcon,
  },
  {
    id: "activity-logs",
    path: "/logs",
    code: "07",
    coords: "RA 18h48m · +03°",
    label: "Activity Logs",
    shortLabel: "Logs",
    placeholder: false,
    icon: LogsIcon,
  },
  {
    id: "system-diagnostics",
    path: "/diagnostics",
    code: "08",
    coords: "RA 21h14m · -18°",
    label: "System Diagnostics",
    shortLabel: "Diag",
    placeholder: false,
    icon: DiagnosticsIcon,
  },
  {
    id: "system-settings",
    path: "/settings",
    code: "09",
    coords: "RA 23h50m · +41°",
    label: "System Settings",
    shortLabel: "Settings",
    placeholder: false,
    icon: SettingsIcon,
  },
];

export function getSectorByPath(pathname: string): SectorMeta {
  if (pathname === "/") return SECTORS[0];
  return (
    SECTORS.find((sector) => sector.path !== "/" && pathname.startsWith(sector.path)) ??
    SECTORS[0]
  );
}
