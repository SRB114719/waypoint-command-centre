import { useSyncExternalStore } from "react";
import type {
  CameraPose,
  NavigateRoomOptions,
  RoomId,
  SpatialRuntimeState,
  SpatialSnapshot,
  Vec3Tuple,
} from "./types";
import {
  DEFAULT_ROOM_ID,
  findShortestPath,
  getDirectEdge,
  getRoom,
  isValidRoomId,
} from "./vesselGraph";

type Listener = () => void;

function copyVec3(source: Vec3Tuple): [number, number, number] {
  return [source[0], source[1], source[2]];
}

function assignVec3(target: [number, number, number], source: Vec3Tuple): void {
  target[0] = source[0];
  target[1] = source[1];
  target[2] = source[2];
}

function resolveTargetPose(roomId: RoomId, consoleOpen: boolean): CameraPose {
  const room = getRoom(roomId);
  if (consoleOpen && room.consoleCamera) {
    return room.consoleCamera;
  }
  return room.establishingCamera;
}

function createInitialSnapshot(): SpatialSnapshot {
  const defaultRoom = getRoom(DEFAULT_ROOM_ID);
  return Object.freeze({
    activeRoomId: defaultRoom.id,
    previousRoomId: null,
    activeDeckId: defaultRoom.deckId,
    transitionStatus: "idle" as const,
    transitionMode: "instant" as const,
    transitionEdgeKind: null,
    transitionPath: Object.freeze([defaultRoom.id]),
    consoleOpen: true,
    activePlanetSlug: null,
  });
}

function createInitialRuntime(): SpatialRuntimeState {
  const initialPose = resolveTargetPose(DEFAULT_ROOM_ID, true);
  return {
    cameraPosition: copyVec3(initialPose.position),
    cameraLookAt: copyVec3(initialPose.lookAt),
    targetPosition: copyVec3(initialPose.position),
    targetLookAt: copyVec3(initialPose.lookAt),
    targetFov: initialPose.fov,
    transitionProgress: 1,
    doorOpenFactors: {},
    elevatorProgress: 0,
    pointerNdc: { x: 0, y: 0 },
    hoveredInteractableId: null,
  };
}

let currentSnapshot: SpatialSnapshot = createInitialSnapshot();
const listeners = new Set<Listener>();

/**
 * High-frequency mutable runtime state read/written imperatively by 3D frame loops
 * and pointer handlers. Mutations here intentionally never notify React subscribers.
 */
export const spatialRuntime: SpatialRuntimeState = createInitialRuntime();

function emitSnapshot(next: SpatialSnapshot): void {
  currentSnapshot = Object.freeze(next);
  listeners.forEach((listener) => {
    listener();
  });
}

export function setRuntimePointerNdc(x: number, y: number): void {
  spatialRuntime.pointerNdc.x = x;
  spatialRuntime.pointerNdc.y = y;
}

export function setRuntimeDoorFactor(edgeId: string, openFactor: number): void {
  spatialRuntime.doorOpenFactors[edgeId] = Math.max(0, Math.min(1, openFactor));
}

export function setRuntimeHoveredInteractable(id: string | null): void {
  spatialRuntime.hoveredInteractableId = id;
}

export function syncRuntimeCameraToActivePose(snap: boolean): void {
  const pose = resolveTargetPose(
    currentSnapshot.activeRoomId,
    currentSnapshot.consoleOpen,
  );
  assignVec3(spatialRuntime.targetPosition, pose.position);
  assignVec3(spatialRuntime.targetLookAt, pose.lookAt);
  spatialRuntime.targetFov = pose.fov;

  if (snap) {
    assignVec3(spatialRuntime.cameraPosition, pose.position);
    assignVec3(spatialRuntime.cameraLookAt, pose.lookAt);
    spatialRuntime.transitionProgress = 1;
  }
}

export const spatialStore = {
  getSnapshot(): SpatialSnapshot {
    return currentSnapshot;
  },

  subscribe(listener: Listener): () => void {
    listeners.add(listener);
    return () => {
      listeners.delete(listener);
    };
  },

  navigateToRoom(targetRoomId: RoomId, options: NavigateRoomOptions = {}): void {
    if (!isValidRoomId(targetRoomId)) {
      return;
    }

    const mode = options.mode ?? "cinematic";
    const nextConsoleOpen = options.openConsole ?? currentSnapshot.consoleOpen;
    const isSameRoom = targetRoomId === currentSnapshot.activeRoomId;

    if (
      isSameRoom &&
      nextConsoleOpen === currentSnapshot.consoleOpen &&
      currentSnapshot.transitionStatus === "idle"
    ) {
      return;
    }

    const targetRoom = getRoom(targetRoomId);
    const targetPose = resolveTargetPose(targetRoomId, nextConsoleOpen);

    if (isSameRoom) {
      assignVec3(spatialRuntime.targetPosition, targetPose.position);
      assignVec3(spatialRuntime.targetLookAt, targetPose.lookAt);
      spatialRuntime.targetFov = targetPose.fov;
      if (mode === "instant") {
        assignVec3(spatialRuntime.cameraPosition, targetPose.position);
        assignVec3(spatialRuntime.cameraLookAt, targetPose.lookAt);
        spatialRuntime.transitionProgress = 1;
      }

      emitSnapshot({
        ...currentSnapshot,
        consoleOpen: nextConsoleOpen,
        transitionMode: mode,
      });
      return;
    }

    const path = findShortestPath(currentSnapshot.activeRoomId, targetRoomId);
    const directEdge = getDirectEdge(currentSnapshot.activeRoomId, targetRoomId);
    const edgeKind =
      options.edgeKind ??
      directEdge?.kind ??
      path?.steps[0]?.edge.kind ??
      null;
    const roomIds = path ? Object.freeze([...path.roomIds]) : Object.freeze([targetRoomId]);

    assignVec3(spatialRuntime.targetPosition, targetPose.position);
    assignVec3(spatialRuntime.targetLookAt, targetPose.lookAt);
    spatialRuntime.targetFov = targetPose.fov;

    if (mode === "instant") {
      assignVec3(spatialRuntime.cameraPosition, targetPose.position);
      assignVec3(spatialRuntime.cameraLookAt, targetPose.lookAt);
      spatialRuntime.transitionProgress = 1;

      emitSnapshot({
        ...currentSnapshot,
        activeRoomId: targetRoomId,
        previousRoomId: currentSnapshot.activeRoomId,
        activeDeckId: targetRoom.deckId,
        transitionStatus: "idle",
        transitionMode: "instant",
        transitionEdgeKind: null,
        transitionPath: Object.freeze([targetRoomId]),
        consoleOpen: nextConsoleOpen,
      });
      return;
    }

    spatialRuntime.transitionProgress = 0;

    emitSnapshot({
      ...currentSnapshot,
      activeRoomId: targetRoomId,
      previousRoomId: currentSnapshot.activeRoomId,
      activeDeckId: targetRoom.deckId,
      transitionStatus: "transitioning",
      transitionMode: "cinematic",
      transitionEdgeKind: edgeKind,
      transitionPath: roomIds,
      consoleOpen: nextConsoleOpen,
    });
  },

  completeTransition(): void {
    if (currentSnapshot.transitionStatus === "idle") {
      return;
    }

    const targetPose = resolveTargetPose(
      currentSnapshot.activeRoomId,
      currentSnapshot.consoleOpen,
    );
    assignVec3(spatialRuntime.cameraPosition, targetPose.position);
    assignVec3(spatialRuntime.cameraLookAt, targetPose.lookAt);
    assignVec3(spatialRuntime.targetPosition, targetPose.position);
    assignVec3(spatialRuntime.targetLookAt, targetPose.lookAt);
    spatialRuntime.targetFov = targetPose.fov;
    spatialRuntime.transitionProgress = 1;

    emitSnapshot({
      ...currentSnapshot,
      transitionStatus: "idle",
      transitionEdgeKind: null,
      transitionPath: Object.freeze([currentSnapshot.activeRoomId]),
    });
  },

  setConsoleOpen(open: boolean): void {
    if (currentSnapshot.consoleOpen === open) {
      return;
    }

    const nextPose = resolveTargetPose(currentSnapshot.activeRoomId, open);
    assignVec3(spatialRuntime.targetPosition, nextPose.position);
    assignVec3(spatialRuntime.targetLookAt, nextPose.lookAt);
    spatialRuntime.targetFov = nextPose.fov;

    emitSnapshot({
      ...currentSnapshot,
      consoleOpen: open,
    });
  },

  toggleConsole(): void {
    this.setConsoleOpen(!currentSnapshot.consoleOpen);
  },

  setActivePlanetSlug(slug: string | null): void {
    const normalized = slug && slug.trim().length > 0 ? slug.trim() : null;
    if (currentSnapshot.activePlanetSlug === normalized) {
      return;
    }

    emitSnapshot({
      ...currentSnapshot,
      activePlanetSlug: normalized,
    });
  },

  reset(): void {
    const freshRuntime = createInitialRuntime();
    assignVec3(spatialRuntime.cameraPosition, freshRuntime.cameraPosition);
    assignVec3(spatialRuntime.cameraLookAt, freshRuntime.cameraLookAt);
    assignVec3(spatialRuntime.targetPosition, freshRuntime.targetPosition);
    assignVec3(spatialRuntime.targetLookAt, freshRuntime.targetLookAt);
    spatialRuntime.targetFov = freshRuntime.targetFov;
    spatialRuntime.transitionProgress = freshRuntime.transitionProgress;
    spatialRuntime.doorOpenFactors = {};
    spatialRuntime.elevatorProgress = 0;
    spatialRuntime.pointerNdc.x = 0;
    spatialRuntime.pointerNdc.y = 0;
    spatialRuntime.hoveredInteractableId = null;

    emitSnapshot(createInitialSnapshot());
  },
};

export function useSpatialSnapshot(): SpatialSnapshot {
  return useSyncExternalStore(
    spatialStore.subscribe,
    spatialStore.getSnapshot,
    spatialStore.getSnapshot,
  );
}

/**
 * Subscribe to a slice of `SpatialSnapshot`.
 * Selectors should return primitives or referentially stable values to avoid
 * unnecessary React re-renders.
 */
export function useSpatialSelector<T>(
  selector: (snapshot: SpatialSnapshot) => T,
): T {
  return useSyncExternalStore(
    spatialStore.subscribe,
    () => selector(spatialStore.getSnapshot()),
    () => selector(spatialStore.getSnapshot()),
  );
}
