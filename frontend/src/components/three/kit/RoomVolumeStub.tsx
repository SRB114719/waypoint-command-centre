import { useEffect, useMemo, type ReactNode } from "react";
import {
  getEdgesForRoom,
  getRoom,
  type RoomId,
  type SpatialEdge,
  type Vec3Tuple,
} from "../../../spatial";
import { getVesselMaterials } from "../materials/vesselMaterials";
import { SpatialInteractable } from "./SpatialInteractable";

export interface RoomVolumeStubProps {
  readonly roomId: RoomId;
  readonly hideConsoleStub?: boolean;
  readonly onSelectEdge?: (targetRoomId: RoomId, edge: SpatialEdge) => void;
  readonly onSelectConsole?: (roomId: RoomId) => void;
  readonly children?: ReactNode;
}

interface DoorPlacement {
  readonly position: Vec3Tuple;
  readonly rotation: Vec3Tuple;
}

/**
 * Perimeter doorway slots positioned along side bulkheads and off-centre rear
 * corners so the central rear sightline (`x = 0, z > 0`) remains completely
 * unobstructed for establishing cameras across all hub and side rooms.
 */
export const DOOR_SLOTS: readonly DoorPlacement[] = [
  { position: [-7.6, 1.5, -2.4], rotation: [0, Math.PI / 2, 0] },
  { position: [7.6, 1.5, -2.4], rotation: [0, -Math.PI / 2, 0] },
  { position: [-7.6, 1.5, 2.4], rotation: [0, Math.PI / 2, 0] },
  { position: [7.6, 1.5, 2.4], rotation: [0, -Math.PI / 2, 0] },
  { position: [-5.2, 1.5, 6.6], rotation: [0, Math.PI, 0] },
  { position: [5.2, 1.5, 6.6], rotation: [0, Math.PI, 0] },
];

const CORNER_RIB_POSITIONS: readonly Vec3Tuple[] = [
  [-7.5, 2.4, -6.5],
  [7.5, 2.4, -6.5],
  [-7.5, 2.4, 6.5],
  [7.5, 2.4, 6.5],
];

const CROSS_BEAM_Z_OFFSETS: readonly number[] = [-3.2, 3.2];

/**
 * Lightweight reusable architectural volume placeholder for spatial nodes
 * prior to Stage 3+ room-specific modelling.
 *
 * Uses shared cached materials (`getVesselMaterials`) so unmounting a room
 * never disposes GPU materials still needed by neighboring rooms.
 */
export function RoomVolumeStub({
  roomId,
  hideConsoleStub = false,
  onSelectEdge,
  onSelectConsole,
  children,
}: RoomVolumeStubProps) {
  const room = getRoom(roomId);
  const edges = useMemo(() => getEdgesForRoom(roomId), [roomId]);
  const materials = getVesselMaterials();
  const [ox, oy, oz] = room.worldOrigin;

  useEffect(() => {
    if (import.meta.env.DEV && edges.length > DOOR_SLOTS.length) {
      console.warn(
        `[RoomVolumeStub] Room "${roomId}" has ${edges.length} graph edges, exceeding ${DOOR_SLOTS.length} available doorway slots.`,
      );
    }
  }, [roomId, edges.length]);

  return (
    <group name={`room-${room.id}`} position={[ox, oy, oz]}>
      {/* Matte graphite deck plate */}
      <mesh position={[0, -0.1, 0]} material={materials.graphiteDeckPlate}>
        <boxGeometry args={[16, 0.2, 14]} />
      </mesh>

      {/* Brushed titanium floor perimeter curb rails */}
      <mesh position={[0, 0.04, -6.85]} material={materials.brushedTitanium}>
        <boxGeometry args={[15.8, 0.08, 0.18]} />
      </mesh>
      <mesh position={[0, 0.04, 6.85]} material={materials.brushedTitanium}>
        <boxGeometry args={[15.8, 0.08, 0.18]} />
      </mesh>
      <mesh position={[-7.85, 0.04, 0]} material={materials.brushedTitanium}>
        <boxGeometry args={[0.18, 0.08, 13.8]} />
      </mesh>
      <mesh position={[7.85, 0.04, 0]} material={materials.brushedTitanium}>
        <boxGeometry args={[0.18, 0.08, 13.8]} />
      </mesh>

      {/* Structural corner framing ribs */}
      {CORNER_RIB_POSITIONS.map(([x, y, z], index) => (
        <mesh
          key={index}
          position={[x, y, z]}
          material={materials.darkTitanium}
        >
          <boxGeometry args={[0.36, 4.8, 0.36]} />
        </mesh>
      ))}

      {/* Overhead brushed titanium cross-beams & white architectural lighting strips */}
      {CROSS_BEAM_Z_OFFSETS.map((z, index) => (
        <group key={index} position={[0, 4.65, z]}>
          <mesh material={materials.darkTitanium}>
            <boxGeometry args={[15.4, 0.22, 0.34]} />
          </mesh>
          <mesh position={[0, -0.13, 0]} material={materials.whiteTaskLight}>
            <boxGeometry args={[10.5, 0.04, 0.1]} />
          </mesh>
        </group>
      ))}

      {/* Forward bulkhead base & reinforced architectural glass viewport */}
      <mesh position={[0, 0.65, -6.75]} material={materials.graphiteHull}>
        <boxGeometry args={[15.4, 1.3, 0.24]} />
      </mesh>
      <mesh position={[0, 2.85, -6.75]} material={materials.reinforcedGlass}>
        <boxGeometry args={[14.2, 3.1, 0.06]} />
      </mesh>
      <mesh position={[0, 4.5, -6.75]} material={materials.brushedTitanium}>
        <boxGeometry args={[15.4, 0.24, 0.28]} />
      </mesh>

      {/* Physical console pedestal stub when room hosts an interactive console */}
      {room.hasConsole && !hideConsoleStub && (
        <SpatialInteractable
          id={`console-${room.id}`}
          position={[0, 0, -2.4]}
          onActivate={
            onSelectConsole ? () => onSelectConsole(room.id) : undefined
          }
          disabled={!onSelectConsole}
        >
          {({ hovered }) => (
            <group>
              <mesh position={[0, 0.52, 0]} material={materials.graphiteHull}>
                <boxGeometry args={[2.8, 1.04, 0.95]} />
              </mesh>
              <mesh
                position={[0, 1.06, -0.05]}
                rotation={[-0.22, 0, 0]}
                material={materials.brushedTitanium}
              >
                <boxGeometry args={[2.9, 0.07, 0.92]} />
              </mesh>
              <mesh
                position={[0, 1.11, -0.06]}
                rotation={[-0.22, 0, 0]}
                material={
                  hovered ? materials.icyBlueActive : materials.icyBlueSignal
                }
              >
                <boxGeometry args={[2.3, 0.02, 0.42]} />
              </mesh>
            </group>
          )}
        </SpatialInteractable>
      )}

      {/* Perimeter doorway stubs mapped from the logical navigation graph */}
      {edges.slice(0, DOOR_SLOTS.length).map((edge, idx) => {
        const slot = DOOR_SLOTS[idx];
        const targetId = edge.from === room.id ? edge.to : edge.from;
        return (
          <SpatialInteractable
            key={edge.id}
            id={`door-${edge.id}`}
            position={slot.position}
            rotation={slot.rotation}
            onActivate={
              onSelectEdge ? () => onSelectEdge(targetId, edge) : undefined
            }
            disabled={!onSelectEdge}
          >
            {({ hovered }) => (
              <group>
                {/* Brushed titanium door surround */}
                <mesh position={[0, 0, 0]} material={materials.darkTitanium}>
                  <boxGeometry args={[2.3, 3.0, 0.26]} />
                </mesh>
                {/* Matte graphite sliding door leaf */}
                <mesh
                  position={[0, -0.05, 0.04]}
                  material={materials.graphiteHull}
                >
                  <boxGeometry args={[1.92, 2.7, 0.22]} />
                </mesh>
                {/* Restrained icy-blue status header bar */}
                <mesh
                  position={[0, 1.34, 0.14]}
                  material={
                    hovered ? materials.icyBlueActive : materials.icyBlueSignal
                  }
                >
                  <boxGeometry args={[1.45, 0.06, 0.04]} />
                </mesh>
              </group>
            )}
          </SpatialInteractable>
        );
      })}

      {/* Slot for future room-specific architectural geometry */}
      {children}
    </group>
  );
}
