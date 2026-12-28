import { Suspense, useCallback, useMemo } from "react";
import { useSound } from "../../../contexts/SoundContext";
import {
  getDirectEdge,
  getRoom,
  isValidRoomId,
  spatialStore,
  useSpatialNavigation,
  useSpatialSelector,
  type RoomId,
  type SpatialEdge,
} from "../../../spatial";
import { VesselLightingRig } from "../kit/VesselLightingRig";
import { computeMountedRoomIds, getLazyRoomComponent } from "./roomRegistry";

/**
 * Manages lazy room mounting, inactive-room culling, active room lighting,
 * and spatial doorway/console interactions inside the persistent 3D scene.
 *
 * - Mounts strictly 1 room while idle and at most 2 rooms during transitions.
 * - Isolates each mounted room in its own `<Suspense>` boundary so loading an
 *   incoming room never blanks the outgoing room.
 * - Never disposes shared vessel materials on room unmount.
 */
export function RoomManager() {
  const { play } = useSound();
  const { navigateToRoom } = useSpatialNavigation();

  // Subscribe strictly to discrete spatial slices (zero per-frame renders).
  const activeRoomId = useSpatialSelector((s) => s.activeRoomId);
  const previousRoomId = useSpatialSelector((s) => s.previousRoomId);
  const transitionStatus = useSpatialSelector((s) => s.transitionStatus);

  const mountedRoomIds = useMemo(
    () => computeMountedRoomIds(activeRoomId, previousRoomId, transitionStatus),
    [activeRoomId, previousRoomId, transitionStatus],
  );

  const activeRoom = isValidRoomId(activeRoomId) ? getRoom(activeRoomId) : null;

  const handleSelectEdge = useCallback(
    (targetRoomId: RoomId, edge: SpatialEdge) => {
      const currentRoomId = spatialStore.getSnapshot().activeRoomId;
      if (!isValidRoomId(targetRoomId) || targetRoomId === currentRoomId) {
        return;
      }

      const isEdgeOnCurrentRoom =
        edge.from === currentRoomId ||
        (edge.bidirectional && edge.to === currentRoomId);

      const graphEdge = getDirectEdge(currentRoomId, targetRoomId);

      if (!isEdgeOnCurrentRoom || !graphEdge) {
        return;
      }

      play("nav");
      navigateToRoom(targetRoomId, {
        mode: "cinematic",
        edgeKind: graphEdge.kind,
      });
    },
    [navigateToRoom, play],
  );

  const handleSelectConsole = useCallback(
    (roomId: RoomId) => {
      // Ignore stale console clicks from outgoing rooms during a transition.
      if (roomId !== spatialStore.getSnapshot().activeRoomId) {
        return;
      }
      play("click");
      spatialStore.setConsoleOpen(true);
    },
    [play],
  );

  return (
    <group name="vessel-room-manager">
      {activeRoom && (
        <VesselLightingRig
          preset={activeRoom.lightingPreset}
          origin={activeRoom.worldOrigin}
        />
      )}

      {mountedRoomIds.map((roomId) => {
        const RoomComponent = getLazyRoomComponent(roomId);
        if (!RoomComponent) {
          return null;
        }
        return (
          <Suspense key={roomId} fallback={null}>
            <RoomComponent
              roomId={roomId}
              isActive={roomId === activeRoomId}
              onSelectEdge={handleSelectEdge}
              onSelectConsole={handleSelectConsole}
            />
          </Suspense>
        );
      })}
    </group>
  );
}
