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

import {
  getDeck,
  getRoom,
  isDeckId,
  resolveRoomFromPathname,
  type RoomId,
  type ZoneScope,
} from "../spatial";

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
  id: SectorId | RoomId;
  roomId: RoomId;
  deckId: ZoneScope;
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
    roomId: "command-bridge",
    deckId: "deck-01",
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
    roomId: "mission-operations",
    deckId: "deck-03",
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
    roomId: "navigation-chamber",
    deckId: "deck-02",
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
    roomId: "research-laboratory",
    deckId: "deck-03",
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
    roomId: "achievement-gallery",
    deckId: "deck-05",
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
    roomId: "communications-centre",
    deckId: "deck-04",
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
    roomId: "ship-archives",
    deckId: "deck-05",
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
    roomId: "engineering-core",
    deckId: "deck-04",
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
    roomId: "configuration-room",
    deckId: "deck-05",
    path: "/settings",
    code: "09",
    coords: "RA 23h50m · +41°",
    label: "System Settings",
    shortLabel: "Settings",
    placeholder: false,
    icon: SettingsIcon,
  },
];

function getIconForDeck(deckId: ZoneScope): ComponentType<{ className?: string }> {
  switch (deckId) {
    case "deck-01":
      return CommandDeckIcon;
    case "deck-02":
      return GalaxyIcon;
    case "deck-03":
      return MissionsIcon;
    case "deck-04":
      return DiagnosticsIcon;
    case "deck-05":
      return LogsIcon;
    default:
      return GalaxyIcon;
  }
}

export function getSectorByPath(pathname: string): SectorMeta {
  if (pathname === "/") return SECTORS[0];

  const matchedSector = SECTORS.find(
    (sector) => sector.path !== "/" && pathname.startsWith(sector.path),
  );
  if (matchedSector) {
    return matchedSector;
  }

  if (pathname.startsWith("/vessel/")) {
    const roomId = resolveRoomFromPathname(pathname);
    const canonicalSector = SECTORS.find((sector) => sector.roomId === roomId);
    if (canonicalSector) {
      return canonicalSector;
    }

    const room = getRoom(roomId);
    const deck = isDeckId(room.deckId) ? getDeck(room.deckId) : null;
    return {
      id: room.id,
      roomId: room.id,
      deckId: room.deckId,
      path: `/vessel/${room.id}`,
      code: deck ? deck.number : "VSL",
      coords: room.code,
      label: room.name,
      shortLabel: room.shortLabel,
      placeholder: false,
      icon: getIconForDeck(room.deckId),
    };
  }

  return SECTORS[0];
}
