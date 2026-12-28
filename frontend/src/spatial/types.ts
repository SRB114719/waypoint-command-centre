export type Vec3Tuple = readonly [number, number, number];

export type DeckId =
  | "deck-01"
  | "deck-02"
  | "deck-03"
  | "deck-04"
  | "deck-05";

export type ZoneScope = DeckId | "vessel";

export type DeckRoomId =
  | "command-bridge"
  | "captains-station"
  | "observation-lounge"
  | "navigation-chamber"
  | "stellar-observatory"
  | "expedition-room"
  | "mission-operations"
  | "research-laboratory"
  | "analysis-room"
  | "engineering-core"
  | "communications-centre"
  | "maintenance-bay"
  | "ship-archives"
  | "achievement-gallery"
  | "configuration-room";

export type VesselZoneId =
  | "observation-atrium"
  | "rear-hangar"
  | "vessel-exterior";

export type RoomId = DeckRoomId | VesselZoneId;

export type EdgeKind =
  | "corridor-door"
  | "elevator"
  | "atrium-link"
  | "exterior-transition";

export type TransitionMode = "cinematic" | "instant";

export type TransitionStatus = "idle" | "transitioning";

export type LightingPresetId =
  | "bridge-starlight"
  | "command-focused"
  | "lounge-panoramic"
  | "navigation-holo"
  | "observatory-deep"
  | "operations-task"
  | "lab-clean"
  | "engineering-industrial"
  | "comms-array"
  | "archive-quiet"
  | "gallery-spot"
  | "config-minimal"
  | "atrium-open"
  | "hangar-bay"
  | "exterior-orbital";

export interface CameraPose {
  readonly position: Vec3Tuple;
  readonly lookAt: Vec3Tuple;
  readonly fov: number;
  readonly parallaxScale: number;
}

export interface DeckMeta {
  readonly id: DeckId;
  readonly number: string;
  readonly code: string;
  readonly name: string;
  readonly spineHubRoomId: DeckRoomId;
  readonly roomIds: readonly DeckRoomId[];
}

export interface RoomNode {
  readonly id: RoomId;
  readonly deckId: ZoneScope;
  readonly isVesselZone: boolean;
  readonly code: string;
  readonly name: string;
  readonly shortLabel: string;
  readonly summary: string;
  readonly primaryRoute: string | null;
  readonly hasConsole: boolean;
  readonly allowOrbit: boolean;
  readonly lightingPreset: LightingPresetId;
  readonly worldOrigin: Vec3Tuple;
  readonly establishingCamera: CameraPose;
  readonly consoleCamera: CameraPose | null;
}

export interface SpatialEdge {
  readonly id: string;
  readonly from: RoomId;
  readonly to: RoomId;
  readonly kind: EdgeKind;
  readonly label: string;
  readonly bidirectional: boolean;
  readonly waypoints?: readonly Vec3Tuple[];
}

export interface PathStep {
  readonly from: RoomId;
  readonly to: RoomId;
  readonly edge: SpatialEdge;
}

export interface SpatialPath {
  readonly from: RoomId;
  readonly to: RoomId;
  readonly roomIds: readonly RoomId[];
  readonly steps: readonly PathStep[];
}

export interface SpatialSnapshot {
  readonly activeRoomId: RoomId;
  readonly previousRoomId: RoomId | null;
  readonly activeDeckId: ZoneScope;
  readonly transitionStatus: TransitionStatus;
  readonly transitionMode: TransitionMode;
  readonly transitionEdgeKind: EdgeKind | null;
  readonly transitionPath: readonly RoomId[];
  readonly consoleOpen: boolean;
  readonly activePlanetSlug: string | null;
}

export interface SpatialRuntimeState {
  cameraPosition: [number, number, number];
  cameraLookAt: [number, number, number];
  targetPosition: [number, number, number];
  targetLookAt: [number, number, number];
  targetFov: number;
  transitionProgress: number;
  doorOpenFactors: Record<string, number>;
  elevatorProgress: number;
  pointerNdc: { x: number; y: number };
  hoveredInteractableId: string | null;
}

export interface NavigateRoomOptions {
  readonly mode?: TransitionMode;
  readonly openConsole?: boolean;
  readonly edgeKind?: EdgeKind | null;
}
