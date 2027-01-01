import type {
  DeckId,
  DeckMeta,
  PathStep,
  RoomId,
  RoomNode,
  SpatialEdge,
  SpatialPath,
} from "./types";

export const DEFAULT_ROOM_ID: RoomId = "command-bridge";

export const DECKS: readonly DeckMeta[] = [
  {
    id: "deck-01",
    number: "01",
    code: "DECK 01",
    name: "Command",
    spineHubRoomId: "command-bridge",
    roomIds: ["command-bridge", "captains-station", "observation-lounge"],
  },
  {
    id: "deck-02",
    number: "02",
    code: "DECK 02",
    name: "Navigation & Exploration",
    spineHubRoomId: "navigation-chamber",
    roomIds: ["navigation-chamber", "stellar-observatory", "expedition-room"],
  },
  {
    id: "deck-03",
    number: "03",
    code: "DECK 03",
    name: "Operations & Science",
    spineHubRoomId: "mission-operations",
    roomIds: ["mission-operations", "research-laboratory", "analysis-room"],
  },
  {
    id: "deck-04",
    number: "04",
    code: "DECK 04",
    name: "Engineering & Communications",
    spineHubRoomId: "engineering-core",
    roomIds: ["engineering-core", "communications-centre", "maintenance-bay"],
  },
  {
    id: "deck-05",
    number: "05",
    code: "DECK 05",
    name: "Archives & Personnel",
    spineHubRoomId: "ship-archives",
    roomIds: ["ship-archives", "achievement-gallery", "configuration-room"],
  },
];

export const ROOMS: readonly RoomNode[] = [
  // Deck 01 — Command
  {
    id: "command-bridge",
    deckId: "deck-01",
    isVesselZone: false,
    code: "D01-BRG",
    name: "Command Bridge",
    shortLabel: "Bridge",
    summary: "Primary forward command helm overlooking deep space.",
    primaryRoute: "/",
    hasConsole: true,
    allowOrbit: false,
    lightingPreset: "bridge-starlight",
    worldOrigin: [0, 20, 0],
    establishingCamera: {
      position: [0, 22.8, 10.5],
      lookAt: [0, 21.4, -6],
      fov: 42,
      parallaxScale: 0.35,
    },
    consoleCamera: {
      position: [0, 21.9, 5.2],
      lookAt: [0, 21.1, -2.5],
      fov: 38,
      parallaxScale: 0.1,
    },
  },
  {
    id: "captains-station",
    deckId: "deck-01",
    isVesselZone: false,
    code: "D01-CPT",
    name: "Captain's Station",
    shortLabel: "Captain",
    summary: "Focused command alcove overlooking the forward bridge spine.",
    primaryRoute: null,
    hasConsole: true,
    allowOrbit: false,
    lightingPreset: "command-focused",
    worldOrigin: [-16, 20, 6],
    establishingCamera: {
      position: [-12.5, 22.2, 12.2],
      lookAt: [-16.5, 21.2, 4.5],
      fov: 40,
      parallaxScale: 0.25,
    },
    consoleCamera: {
      position: [-14.2, 21.6, 8.8],
      lookAt: [-16.2, 21.1, 5.2],
      fov: 36,
      parallaxScale: 0.08,
    },
  },
  {
    id: "observation-lounge",
    deckId: "deck-01",
    isVesselZone: false,
    code: "D01-LNG",
    name: "Observation Lounge",
    shortLabel: "Lounge",
    summary: "Panoramic reinforced-glass lounge linking Command to the Atrium.",
    primaryRoute: null,
    hasConsole: false,
    allowOrbit: false,
    lightingPreset: "lounge-panoramic",
    worldOrigin: [16, 20, 6],
    establishingCamera: {
      position: [12, 22.4, 13.5],
      lookAt: [16.5, 21.2, 1],
      fov: 44,
      parallaxScale: 0.4,
    },
    consoleCamera: null,
  },

  // Deck 02 — Navigation & Exploration
  {
    id: "navigation-chamber",
    deckId: "deck-02",
    isVesselZone: false,
    code: "D02-NAV",
    name: "Navigation Chamber",
    shortLabel: "Nav",
    summary: "Orbital system plotting chamber and Planet Inspector station.",
    primaryRoute: "/galaxy",
    hasConsole: true,
    allowOrbit: true,
    lightingPreset: "navigation-holo",
    worldOrigin: [0, 10, 0],
    establishingCamera: {
      position: [-2.8, 13.15, 7.35],
      lookAt: [0.4, 12.0, -3.8],
      fov: 48,
      parallaxScale: 0.2,
    },
    consoleCamera: {
      position: [-2.4, 12.95, 7.2],
      lookAt: [0.3, 11.95, -3.6],
      fov: 46,
      parallaxScale: 0.05,
    },
  },
  {
    id: "stellar-observatory",
    deckId: "deck-02",
    isVesselZone: false,
    code: "D02-OBS",
    name: "Stellar Observatory",
    shortLabel: "Observatory",
    summary: "Vaulted reinforced-glass dome tuned for deep-space observation.",
    primaryRoute: null,
    hasConsole: false,
    allowOrbit: false,
    lightingPreset: "observatory-deep",
    worldOrigin: [18, 10, 4],
    establishingCamera: {
      position: [14.5, 13.1, 11.5],
      lookAt: [19, 11.5, -3],
      fov: 46,
      parallaxScale: 0.4,
    },
    consoleCamera: null,
  },
  {
    id: "expedition-room",
    deckId: "deck-02",
    isVesselZone: false,
    code: "D02-EXP",
    name: "Expedition Room",
    shortLabel: "Expedition",
    summary: "Tactical briefing bay for exploration planning and deployment.",
    primaryRoute: null,
    hasConsole: true,
    allowOrbit: false,
    lightingPreset: "operations-task",
    worldOrigin: [-18, 10, 4],
    establishingCamera: {
      position: [-14.2, 12.6, 11.4],
      lookAt: [-18.2, 11.2, 2.5],
      fov: 42,
      parallaxScale: 0.28,
    },
    consoleCamera: {
      position: [-16, 11.8, 7.5],
      lookAt: [-18, 11.0, 3.2],
      fov: 38,
      parallaxScale: 0.08,
    },
  },

  // Deck 03 — Operations & Science
  {
    id: "mission-operations",
    deckId: "deck-03",
    isVesselZone: false,
    code: "D03-OPS",
    name: "Mission Operations",
    shortLabel: "Missions",
    summary: "Tiered mission control pit for active operations and completion verification.",
    primaryRoute: "/missions",
    hasConsole: true,
    allowOrbit: false,
    lightingPreset: "operations-task",
    worldOrigin: [0, 0, 0],
    establishingCamera: {
      position: [0, 3.0, 10.2],
      lookAt: [0, 1.2, -3.5],
      fov: 42,
      parallaxScale: 0.3,
    },
    consoleCamera: {
      position: [0, 2.1, 5.4],
      lookAt: [0, 1.1, -1.5],
      fov: 38,
      parallaxScale: 0.08,
    },
  },
  {
    id: "research-laboratory",
    deckId: "deck-03",
    isVesselZone: false,
    code: "D03-LAB",
    name: "Research Laboratory",
    shortLabel: "Lab",
    summary: "Clean scientific workstation bay housing research dossiers and notes.",
    primaryRoute: "/research",
    hasConsole: true,
    allowOrbit: false,
    lightingPreset: "lab-clean",
    worldOrigin: [-18, 0, 2],
    establishingCamera: {
      position: [-13.8, 2.6, 9.6],
      lookAt: [-18.2, 1.2, 0.2],
      fov: 42,
      parallaxScale: 0.28,
    },
    consoleCamera: {
      position: [-15.8, 1.9, 6.1],
      lookAt: [-18, 1.1, 1.4],
      fov: 38,
      parallaxScale: 0.08,
    },
  },
  {
    id: "analysis-room",
    deckId: "deck-03",
    isVesselZone: false,
    code: "D03-ANL",
    name: "Analysis Room",
    shortLabel: "Analysis",
    summary: "Low-glare precision review chamber adjoining the Research Laboratory.",
    primaryRoute: null,
    hasConsole: true,
    allowOrbit: false,
    lightingPreset: "command-focused",
    worldOrigin: [-34, 0, 2],
    establishingCamera: {
      position: [-30.4, 2.4, 8.8],
      lookAt: [-34.2, 1.1, 0.8],
      fov: 40,
      parallaxScale: 0.24,
    },
    consoleCamera: {
      position: [-32.2, 1.8, 5.6],
      lookAt: [-34, 1.0, 1.4],
      fov: 36,
      parallaxScale: 0.08,
    },
  },

  // Deck 04 — Engineering & Communications
  {
    id: "engineering-core",
    deckId: "deck-04",
    isVesselZone: false,
    code: "D04-ENG",
    name: "Engineering Core",
    shortLabel: "Eng Core",
    summary: "Industrial power spine and system diagnostics telemetry bay.",
    primaryRoute: "/diagnostics",
    hasConsole: true,
    allowOrbit: false,
    lightingPreset: "engineering-industrial",
    worldOrigin: [0, -10, 0],
    establishingCamera: {
      position: [0, -6.8, 10.6],
      lookAt: [0, -8.8, -3.2],
      fov: 44,
      parallaxScale: 0.32,
    },
    consoleCamera: {
      position: [0, -8.0, 5.6],
      lookAt: [0, -9.0, -1.6],
      fov: 38,
      parallaxScale: 0.08,
    },
  },
  {
    id: "communications-centre",
    deckId: "deck-04",
    isVesselZone: false,
    code: "D04-COM",
    name: "Communications Centre",
    shortLabel: "Comms",
    summary: "Signal array workstation bay managing local dispatches and pinboard.",
    primaryRoute: "/comms",
    hasConsole: true,
    allowOrbit: false,
    lightingPreset: "comms-array",
    worldOrigin: [-18, -10, 2],
    establishingCamera: {
      position: [-14.0, -7.4, 9.6],
      lookAt: [-18.2, -8.8, 0.2],
      fov: 42,
      parallaxScale: 0.28,
    },
    consoleCamera: {
      position: [-16.0, -8.2, 6.0],
      lookAt: [-18.0, -9.0, 1.4],
      fov: 38,
      parallaxScale: 0.08,
    },
  },
  {
    id: "maintenance-bay",
    deckId: "deck-04",
    isVesselZone: false,
    code: "D04-MNT",
    name: "Maintenance Bay",
    shortLabel: "Maint",
    summary: "Utility service bay linking Engineering Core to the Rear Hangar.",
    primaryRoute: null,
    hasConsole: true,
    allowOrbit: false,
    lightingPreset: "engineering-industrial",
    worldOrigin: [18, -10, 4],
    establishingCamera: {
      position: [14.0, -7.2, 11.4],
      lookAt: [18.5, -8.8, 1.8],
      fov: 44,
      parallaxScale: 0.3,
    },
    consoleCamera: {
      position: [16.2, -8.1, 7.6],
      lookAt: [18.2, -9.0, 3.0],
      fov: 38,
      parallaxScale: 0.08,
    },
  },

  // Deck 05 — Archives & Personnel
  {
    id: "ship-archives",
    deckId: "deck-05",
    isVesselZone: false,
    code: "D05-ARC",
    name: "Ship Archives",
    shortLabel: "Archives",
    summary: "Vaulted data bay storing chronological activity, XP, and mission ledgers.",
    primaryRoute: "/logs",
    hasConsole: true,
    allowOrbit: false,
    lightingPreset: "archive-quiet",
    worldOrigin: [0, -20, 0],
    establishingCamera: {
      position: [0, -17.2, 10.0],
      lookAt: [0, -18.8, -3.5],
      fov: 42,
      parallaxScale: 0.28,
    },
    consoleCamera: {
      position: [0, -18.0, 5.4],
      lookAt: [0, -19.0, -1.6],
      fov: 38,
      parallaxScale: 0.08,
    },
  },
  {
    id: "achievement-gallery",
    deckId: "deck-05",
    isVesselZone: false,
    code: "D05-ACH",
    name: "Achievement Gallery",
    shortLabel: "Gallery",
    summary: "Architectural commendation hall exhibiting unlocked vessel records.",
    primaryRoute: "/achievements",
    hasConsole: true,
    allowOrbit: false,
    lightingPreset: "gallery-spot",
    worldOrigin: [-18, -20, 2],
    establishingCamera: {
      position: [-14.0, -17.4, 9.8],
      lookAt: [-18.2, -18.8, 0.2],
      fov: 42,
      parallaxScale: 0.26,
    },
    consoleCamera: {
      position: [-16.0, -18.1, 6.2],
      lookAt: [-18.0, -19.0, 1.4],
      fov: 38,
      parallaxScale: 0.08,
    },
  },
  {
    id: "configuration-room",
    deckId: "deck-05",
    isVesselZone: false,
    code: "D05-CFG",
    name: "Configuration Room",
    shortLabel: "Config",
    summary: "Calibrated system cabin for profile, audio, motion, and render settings.",
    primaryRoute: "/settings",
    hasConsole: true,
    allowOrbit: false,
    lightingPreset: "config-minimal",
    worldOrigin: [18, -20, 2],
    establishingCamera: {
      position: [14.2, -17.6, 9.2],
      lookAt: [18.2, -18.9, 0.8],
      fov: 40,
      parallaxScale: 0.22,
    },
    consoleCamera: {
      position: [16.2, -18.2, 5.8],
      lookAt: [18.0, -19.0, 1.6],
      fov: 36,
      parallaxScale: 0.06,
    },
  },

  // Vessel Zones (Atrium, Hangar, Exterior)
  {
    id: "observation-atrium",
    deckId: "vessel",
    isVesselZone: true,
    code: "VSL-ATR",
    name: "Observation Atrium",
    shortLabel: "Atrium",
    summary: "Multi-level glass core connecting upper decks with deep-space sightlines.",
    primaryRoute: null,
    hasConsole: false,
    allowOrbit: false,
    lightingPreset: "atrium-open",
    worldOrigin: [28, 8, -14],
    establishingCamera: {
      position: [22, 13.5, -2.5],
      lookAt: [29, 7.5, -18],
      fov: 48,
      parallaxScale: 0.42,
    },
    consoleCamera: null,
  },
  {
    id: "rear-hangar",
    deckId: "vessel",
    isVesselZone: true,
    code: "VSL-HNG",
    name: "Rear Hangar",
    shortLabel: "Hangar",
    summary: "Large aft industrial bay with gantry ribs and docking facilities.",
    primaryRoute: null,
    hasConsole: false,
    allowOrbit: false,
    lightingPreset: "hangar-bay",
    worldOrigin: [34, -10, 24],
    establishingCamera: {
      position: [26, -5.0, 36.5],
      lookAt: [36, -8.5, 18],
      fov: 48,
      parallaxScale: 0.35,
    },
    consoleCamera: null,
  },
  {
    id: "vessel-exterior",
    deckId: "vessel",
    isVesselZone: true,
    code: "VSL-EXT",
    name: "Vessel Exterior",
    shortLabel: "Exterior",
    summary: "Orbital exterior vantage surveying the exploration vessel hull.",
    primaryRoute: null,
    hasConsole: false,
    allowOrbit: true,
    lightingPreset: "exterior-orbital",
    worldOrigin: [0, 0, -64],
    establishingCamera: {
      position: [24, 12, -34],
      lookAt: [0, 0, -64],
      fov: 42,
      parallaxScale: 0.25,
    },
    consoleCamera: null,
  },
];

export const SPATIAL_EDGES: readonly SpatialEdge[] = [
  // Deck 01 — intra-deck corridors & mechanical sliding doors
  {
    id: "d01-bridge-captains",
    from: "command-bridge",
    to: "captains-station",
    kind: "corridor-door",
    label: "Captain's Station",
    bidirectional: true,
    waypoints: [[-8, 21.5, 3]],
  },
  {
    id: "d01-bridge-lounge",
    from: "command-bridge",
    to: "observation-lounge",
    kind: "corridor-door",
    label: "Observation Lounge",
    bidirectional: true,
    waypoints: [[8, 21.5, 3]],
  },

  // Deck 02 — intra-deck corridors & mechanical sliding doors
  {
    id: "d02-nav-observatory",
    from: "navigation-chamber",
    to: "stellar-observatory",
    kind: "corridor-door",
    label: "Stellar Observatory",
    bidirectional: true,
    waypoints: [[9, 11.5, 2]],
  },
  {
    id: "d02-nav-expedition",
    from: "navigation-chamber",
    to: "expedition-room",
    kind: "corridor-door",
    label: "Expedition Room",
    bidirectional: true,
    waypoints: [[-9, 11.5, 2]],
  },

  // Deck 03 — intra-deck corridors & mechanical sliding doors
  {
    id: "d03-ops-lab",
    from: "mission-operations",
    to: "research-laboratory",
    kind: "corridor-door",
    label: "Research Laboratory",
    bidirectional: true,
    waypoints: [[-9, 1.5, 1]],
  },
  {
    id: "d03-lab-analysis",
    from: "research-laboratory",
    to: "analysis-room",
    kind: "corridor-door",
    label: "Analysis Room",
    bidirectional: true,
    waypoints: [[-26, 1.5, 2]],
  },

  // Deck 04 — intra-deck corridors & mechanical sliding doors
  {
    id: "d04-eng-comms",
    from: "engineering-core",
    to: "communications-centre",
    kind: "corridor-door",
    label: "Communications Centre",
    bidirectional: true,
    waypoints: [[-9, -8.5, 1]],
  },
  {
    id: "d04-eng-maint",
    from: "engineering-core",
    to: "maintenance-bay",
    kind: "corridor-door",
    label: "Maintenance Bay",
    bidirectional: true,
    waypoints: [[9, -8.5, 2]],
  },
  {
    id: "d04-maint-hangar",
    from: "maintenance-bay",
    to: "rear-hangar",
    kind: "corridor-door",
    label: "Rear Hangar Airlock",
    bidirectional: true,
    waypoints: [[26, -8.5, 14]],
  },

  // Deck 05 — intra-deck corridors & mechanical sliding doors
  {
    id: "d05-archives-gallery",
    from: "ship-archives",
    to: "achievement-gallery",
    kind: "corridor-door",
    label: "Achievement Gallery",
    bidirectional: true,
    waypoints: [[-9, -18.5, 1]],
  },
  {
    id: "d05-archives-config",
    from: "ship-archives",
    to: "configuration-room",
    kind: "corridor-door",
    label: "Configuration Room",
    bidirectional: true,
    waypoints: [[9, -18.5, 1]],
  },

  // Central spine inter-deck elevator shaft
  {
    id: "elev-d01-d02",
    from: "command-bridge",
    to: "navigation-chamber",
    kind: "elevator",
    label: "Spine Lift · Deck 01 ↔ 02",
    bidirectional: true,
    waypoints: [[0, 15, 4]],
  },
  {
    id: "elev-d02-d03",
    from: "navigation-chamber",
    to: "mission-operations",
    kind: "elevator",
    label: "Spine Lift · Deck 02 ↔ 03",
    bidirectional: true,
    waypoints: [[0, 5, 4]],
  },
  {
    id: "elev-d03-d04",
    from: "mission-operations",
    to: "engineering-core",
    kind: "elevator",
    label: "Spine Lift · Deck 03 ↔ 04",
    bidirectional: true,
    waypoints: [[0, -5, 4]],
  },
  {
    id: "elev-d04-d05",
    from: "engineering-core",
    to: "ship-archives",
    kind: "elevator",
    label: "Spine Lift · Deck 04 ↔ 05",
    bidirectional: true,
    waypoints: [[0, -15, 4]],
  },

  // Multi-level Observation Atrium logical links
  {
    id: "atrium-d01-lounge",
    from: "observation-lounge",
    to: "observation-atrium",
    kind: "atrium-link",
    label: "Atrium Overlook (Deck 01)",
    bidirectional: true,
  },
  {
    id: "atrium-d02-observatory",
    from: "stellar-observatory",
    to: "observation-atrium",
    kind: "atrium-link",
    label: "Atrium Walkway (Deck 02)",
    bidirectional: true,
  },
  {
    id: "atrium-d03-ops",
    from: "mission-operations",
    to: "observation-atrium",
    kind: "atrium-link",
    label: "Atrium Concourse (Deck 03)",
    bidirectional: true,
  },

  // Exterior transitions
  {
    id: "ext-hangar-bay",
    from: "rear-hangar",
    to: "vessel-exterior",
    kind: "exterior-transition",
    label: "Hangar Launch Aperture",
    bidirectional: true,
    waypoints: [[28, -4, -12]],
  },
  {
    id: "ext-atrium-vista",
    from: "observation-atrium",
    to: "vessel-exterior",
    kind: "exterior-transition",
    label: "Atrium Exterior Camera",
    bidirectional: true,
  },
];

export const DECK_BY_ID: Readonly<Record<DeckId, DeckMeta>> = Object.freeze(
  DECKS.reduce<Record<DeckId, DeckMeta>>(
    (acc, deck) => {
      acc[deck.id] = deck;
      return acc;
    },
    {} as Record<DeckId, DeckMeta>,
  ),
);

export const ROOM_BY_ID: Readonly<Record<RoomId, RoomNode>> = Object.freeze(
  ROOMS.reduce<Record<RoomId, RoomNode>>(
    (acc, room) => {
      acc[room.id] = room;
      return acc;
    },
    {} as Record<RoomId, RoomNode>,
  ),
);

const ROOM_BY_ROUTE: ReadonlyMap<string, RoomId> = new Map(
  ROOMS.filter((room): room is RoomNode & { primaryRoute: string } => room.primaryRoute !== null).map(
    (room) => [room.primaryRoute, room.id],
  ),
);

const VESSEL_ROUTE_PREFIX = "/vessel/";

export function isDeckId(value: string): value is DeckId {
  return Object.prototype.hasOwnProperty.call(DECK_BY_ID, value);
}

export function isValidRoomId(value: string): value is RoomId {
  return Object.prototype.hasOwnProperty.call(ROOM_BY_ID, value);
}

export function getDeck(deckId: DeckId): DeckMeta {
  return DECK_BY_ID[deckId];
}

export function getRoom(roomId: RoomId): RoomNode {
  return ROOM_BY_ID[roomId];
}

export function getRoomsByDeck(deckId: DeckId): readonly RoomNode[] {
  return DECK_BY_ID[deckId].roomIds.map((id) => ROOM_BY_ID[id]);
}

export function getDeckRooms(): readonly RoomNode[] {
  return ROOMS.filter((room) => !room.isVesselZone);
}

export function getVesselZones(): readonly RoomNode[] {
  return ROOMS.filter((room) => room.isVesselZone);
}

export function getEdgesForRoom(roomId: RoomId): readonly SpatialEdge[] {
  return SPATIAL_EDGES.filter(
    (edge) => edge.from === roomId || (edge.bidirectional && edge.to === roomId),
  );
}

export function getAdjacentRoomIds(roomId: RoomId): readonly RoomId[] {
  const seen = new Set<RoomId>();
  const adjacent: RoomId[] = [];

  for (const edge of SPATIAL_EDGES) {
    let neighbor: RoomId | null = null;
    if (edge.from === roomId) {
      neighbor = edge.to;
    } else if (edge.bidirectional && edge.to === roomId) {
      neighbor = edge.from;
    }

    if (neighbor !== null && neighbor !== roomId && !seen.has(neighbor)) {
      seen.add(neighbor);
      adjacent.push(neighbor);
    }
  }

  return adjacent;
}

export function getDirectEdge(from: RoomId, to: RoomId): SpatialEdge | null {
  for (const edge of SPATIAL_EDGES) {
    if (edge.from === from && edge.to === to) return edge;
    if (edge.bidirectional && edge.from === to && edge.to === from) return edge;
  }
  return null;
}

export function findShortestPath(from: RoomId, to: RoomId): SpatialPath | null {
  if (!isValidRoomId(from) || !isValidRoomId(to)) {
    return null;
  }

  if (from === to) {
    return {
      from,
      to,
      roomIds: [from],
      steps: [],
    };
  }

  const visited = new Set<RoomId>([from]);
  const parent = new Map<RoomId, { prev: RoomId; edge: SpatialEdge }>();
  const queue: RoomId[] = [from];

  while (queue.length > 0) {
    const current = queue.shift() as RoomId;

    for (const edge of SPATIAL_EDGES) {
      let next: RoomId | null = null;
      if (edge.from === current) {
        next = edge.to;
      } else if (edge.bidirectional && edge.to === current) {
        next = edge.from;
      }

      if (next === null || visited.has(next)) {
        continue;
      }

      visited.add(next);
      parent.set(next, { prev: current, edge });

      if (next === to) {
        const roomIds: RoomId[] = [to];
        const steps: PathStep[] = [];
        let cursor: RoomId = to;

        while (cursor !== from) {
          const entry = parent.get(cursor);
          if (!entry) break;
          steps.unshift({ from: entry.prev, to: cursor, edge: entry.edge });
          roomIds.unshift(entry.prev);
          cursor = entry.prev;
        }

        return {
          from,
          to,
          roomIds,
          steps,
        };
      }

      queue.push(next);
    }
  }

  return null;
}

function normalizePathname(pathname: string): string {
  if (!pathname) return "/";
  const trimmed = pathname.split("?")[0]?.split("#")[0] ?? "/";
  if (trimmed === "/") return "/";
  return trimmed.endsWith("/") ? trimmed.slice(0, -1) : trimmed;
}

export function resolveRoomFromPathname(pathname: string): RoomId {
  const normalized = normalizePathname(pathname);

  const canonicalRoom = ROOM_BY_ROUTE.get(normalized);
  if (canonicalRoom) {
    return canonicalRoom;
  }

  if (normalized.startsWith(VESSEL_ROUTE_PREFIX)) {
    const candidate = decodeURIComponent(
      normalized.slice(VESSEL_ROUTE_PREFIX.length),
    );
    if (isValidRoomId(candidate)) {
      return candidate;
    }
  }

  return DEFAULT_ROOM_ID;
}

export function getPathForRoom(roomId: RoomId): string {
  const room = ROOM_BY_ID[roomId];
  return room.primaryRoute ?? `${VESSEL_ROUTE_PREFIX}${roomId}`;
}
