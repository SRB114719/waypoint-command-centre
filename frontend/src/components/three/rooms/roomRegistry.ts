import { lazy, type ComponentType, type LazyExoticComponent } from "react";
import {
  isValidRoomId,
  type RoomId,
  type SpatialEdge,
  type TransitionStatus,
} from "../../../spatial";

export interface RoomComponentProps {
  readonly roomId: RoomId;
  readonly isActive: boolean;
  readonly onSelectEdge: (targetRoomId: RoomId, edge: SpatialEdge) => void;
  readonly onSelectConsole: (roomId: RoomId) => void;
}

export type LazyRoomComponent = LazyExoticComponent<
  ComponentType<RoomComponentProps>
>;

/**
 * Shared lazy stub module reused across spatial nodes until dedicated
 * room environments replace individual entries in Stages 2B.4 and 3–10.
 */
export const LazyStubRoomModule: LazyRoomComponent = lazy(
  () => import("./StubRoomModule"),
);

/**
 * Dedicated lazy room module for Deck 02 Navigation Chamber hosting the
 * room-scale holographic galaxy projection inside the persistent Canvas.
 */
export const LazyNavigationChamberModule: LazyRoomComponent = lazy(
  () => import("./NavigationChamberModule"),
);

/**
 * Exhaustive lazy room registry covering all 15 deck rooms and 3 vessel zones.
 */
export const ROOM_COMPONENT_REGISTRY: Readonly<
  Record<RoomId, LazyRoomComponent>
> = Object.freeze({
  // Deck 01 — Command
  "command-bridge": LazyStubRoomModule,
  "captains-station": LazyStubRoomModule,
  "observation-lounge": LazyStubRoomModule,

  // Deck 02 — Navigation & Exploration
  "navigation-chamber": LazyNavigationChamberModule,
  "stellar-observatory": LazyStubRoomModule,
  "expedition-room": LazyStubRoomModule,

  // Deck 03 — Operations & Science
  "mission-operations": LazyStubRoomModule,
  "research-laboratory": LazyStubRoomModule,
  "analysis-room": LazyStubRoomModule,

  // Deck 04 — Engineering & Communications
  "engineering-core": LazyStubRoomModule,
  "communications-centre": LazyStubRoomModule,
  "maintenance-bay": LazyStubRoomModule,

  // Deck 05 — Archives & Personnel
  "ship-archives": LazyStubRoomModule,
  "achievement-gallery": LazyStubRoomModule,
  "configuration-room": LazyStubRoomModule,

  // Vessel Zones
  "observation-atrium": LazyStubRoomModule,
  "rear-hangar": LazyStubRoomModule,
  "vessel-exterior": LazyStubRoomModule,
});

/**
 * Resolves the lazy room component for a `RoomId`.
 * Returns `null` for missing or invalid IDs instead of silently rendering the wrong room.
 */
export function getLazyRoomComponent(roomId: string): LazyRoomComponent | null {
  if (!isValidRoomId(roomId)) {
    return null;
  }
  return ROOM_COMPONENT_REGISTRY[roomId];
}

/**
 * Computes the bounded set of room IDs to mount in the active scene graph:
 * - Idle: strictly `[activeRoomId]` (1 room).
 * - Transitioning: `[activeRoomId, previousRoomId]` when both are valid and distinct (max 2 rooms).
 * - Invalid `activeRoomId`: returns `[]` safely.
 */
export function computeMountedRoomIds(
  activeRoomId: RoomId | string,
  previousRoomId: RoomId | string | null,
  transitionStatus: TransitionStatus,
): readonly RoomId[] {
  if (!isValidRoomId(activeRoomId)) {
    return [];
  }

  if (
    transitionStatus === "transitioning" &&
    previousRoomId !== null &&
    previousRoomId !== activeRoomId &&
    isValidRoomId(previousRoomId)
  ) {
    return [activeRoomId, previousRoomId];
  }

  return [activeRoomId];
}
