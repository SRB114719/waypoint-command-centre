import { useEffect, useMemo, type ReactNode } from "react";
import { BufferAttribute, BufferGeometry, ExtrudeGeometry, Shape } from "three";
import {
  getEdgesForRoom,
  getRoom,
  type RoomId,
  type SpatialEdge,
  type Vec3Tuple,
} from "../../../spatial";
import { SpatialInteractable } from "../kit/SpatialInteractable";
import { getVesselMaterials } from "../materials/vesselMaterials";

export interface NavigationChamberArchitectureProps {
  readonly roomId: RoomId;
  readonly onSelectEdge?: (targetRoomId: RoomId, edge: SpatialEdge) => void;
  readonly onSelectConsole?: (roomId: RoomId) => void;
  readonly children?: ReactNode;
}

interface DoorAlcoveSlot {
  readonly position: Vec3Tuple;
  readonly rotation: Vec3Tuple;
}

/**
 * Physical dimensions of the Deck 02 Navigation Chamber:
 * - Width:  18.0 m (`x in [-9.0, +9.0]`)
 * - Height:  6.2 m (`y in [0.0, +6.2]`)
 * - Depth:  16.0 m (`z in [-8.0, +8.0]`)
 */
export const NAV_CHAMBER_DIMENSIONS = Object.freeze({
  width: 18,
  height: 6.2,
  depth: 16,
  halfWidth: 9,
  halfDepth: 8,
  pitDepth: 0.22,
  aftLandingHeight: 0.36,
});

/**
 * Mechanical doorway alcoves integrated into the enclosed bulkheads:
 * - Port & starboard side bulkheads for Deck 02 intra-deck corridors
 * - Aft bulkhead flanking alcoves for Deck 01/03 central spine elevators
 */
const DOOR_ALCOVE_SLOTS: readonly DoorAlcoveSlot[] = [
  // Starboard corridor (Stellar Observatory)
  { position: [8.72, 1.55, 1.5], rotation: [0, -Math.PI / 2, 0] },
  // Port corridor (Expedition Room)
  { position: [-8.72, 1.55, 1.5], rotation: [0, Math.PI / 2, 0] },
  // Aft port elevator alcove (Spine Lift D01 <-> D02)
  { position: [-4.4, 1.91, 7.72], rotation: [0, Math.PI, 0] },
  // Aft starboard elevator alcove (Spine Lift D02 <-> D03)
  { position: [4.4, 1.91, 7.72], rotation: [0, Math.PI, 0] },
  // Reserve forward side alcoves
  { position: [-8.72, 1.55, -4.5], rotation: [0, Math.PI / 2, 0] },
  { position: [8.72, 1.55, -4.5], rotation: [0, -Math.PI / 2, 0] },
];

const RIB_Z_POSITIONS: readonly number[] = [-6.0, -3.0, 0.0, 3.0, 6.0];
const BAY_Z_CENTERS: readonly number[] = [-4.5, -1.5, 1.5, 4.5];
const CONDUIT_ANGLES: readonly number[] = [
  0,
  Math.PI / 4,
  Math.PI / 2,
  (3 * Math.PI) / 4,
  Math.PI,
  (5 * Math.PI) / 4,
  (3 * Math.PI) / 2,
  (7 * Math.PI) / 4,
];

/**
 * Deterministic PRNG for exterior deep-space starfield placement (zero Math.random drift).
 */
function seededUnit(seed: number): number {
  const x = Math.sin(seed * 127.1 + 311.7) * 43758.5453123;
  return x - Math.floor(x);
}

/**
 * Builds a single bevelled, canted structural hull rib arch (port or starboard)
 * sweeping continuously from the floor skirting up the wall and into the ceiling truss.
 */
function createHullRibGeometry(): ExtrudeGeometry {
  const shape = new Shape();
  // Outer profile against hull wall (x=0 at inner face of bulkhead, y=0..6.15)
  shape.moveTo(0, 0);
  shape.lineTo(0.68, 0);
  shape.lineTo(0.46, 0.42);
  shape.lineTo(0.42, 4.68);
  shape.lineTo(1.48, 5.74);
  shape.lineTo(3.9, 5.74);
  shape.lineTo(3.9, 6.14);
  shape.lineTo(0, 6.14);
  shape.closePath();

  const geometry = new ExtrudeGeometry(shape, {
    depth: 0.28,
    bevelEnabled: true,
    bevelThickness: 0.04,
    bevelSize: 0.035,
    bevelSegments: 2,
  });
  geometry.translate(0, 0, -0.14);
  geometry.computeVertexNormals();
  return geometry;
}

/**
 * Builds a bevelled wall armor bulkhead plate for recessed architectural bays.
 */
function createBevelledWallPanelGeometry(
  width: number,
  height: number,
  depth: number,
): ExtrudeGeometry {
  const hw = width / 2;
  const hh = height / 2;
  const cut = 0.14;
  const shape = new Shape();
  shape.moveTo(-hw + cut, -hh);
  shape.lineTo(hw - cut, -hh);
  shape.lineTo(hw, -hh + cut);
  shape.lineTo(hw, hh - cut);
  shape.lineTo(hw - cut, hh);
  shape.lineTo(-hw + cut, hh);
  shape.lineTo(-hw, hh - cut);
  shape.lineTo(-hw, -hh + cut);
  shape.closePath();

  const geometry = new ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: true,
    bevelThickness: 0.025,
    bevelSize: 0.025,
    bevelSegments: 2,
  });
  geometry.translate(0, 0, -depth / 2);
  geometry.computeVertexNormals();
  return geometry;
}

/**
 * Exterior deep-space vista visible through the forward panoramic reinforced-glass
 * viewport (`z < -8.0`): deterministic multi-magnitude starfield, a distant shadowed
 * planetary limb with a subtle atmospheric crescent, and exterior vessel prow ribs.
 */
function ExteriorSpaceBackdrop() {
  const materials = getVesselMaterials();

  const starGeometry = useMemo(() => {
    const count = 420;
    const positions = new Float32Array(count * 3);
    const colors = new Float32Array(count * 3);

    const palette: readonly [number, number, number][] = [
      [0.95, 0.97, 1.0],
      [0.82, 0.9, 1.0],
      [0.72, 0.84, 0.96],
      [0.96, 0.93, 0.88],
    ];

    for (let i = 0; i < count; i++) {
      const u = seededUnit(i * 3 + 1);
      const v = seededUnit(i * 3 + 2);
      const w = seededUnit(i * 3 + 3);
      const z = -22 - w * 36;
      const spreadX = Math.abs(z) * 1.15;
      const spreadY = Math.abs(z) * 0.55;

      positions[i * 3] = (u - 0.5) * 2 * spreadX;
      positions[i * 3 + 1] = 2.8 + (v - 0.45) * 2 * spreadY;
      positions[i * 3 + 2] = z;

      const tint = palette[i % palette.length];
      const brightness = 0.45 + seededUnit(i * 7 + 5) * 0.55;
      colors[i * 3] = tint[0] * brightness;
      colors[i * 3 + 1] = tint[1] * brightness;
      colors[i * 3 + 2] = tint[2] * brightness;
    }

    const geom = new BufferGeometry();
    geom.setAttribute("position", new BufferAttribute(positions, 3));
    geom.setAttribute("color", new BufferAttribute(colors, 3));
    return geom;
  }, []);

  useEffect(() => {
    return () => {
      starGeometry.dispose();
    };
  }, [starGeometry]);

  return (
    <group name="navigation-exterior-vista">
      {/* Deep-space void backdrop far beyond the forward viewport */}
      <mesh position={[0, 3.0, -64]}>
        <planeGeometry args={[140, 80]} />
        <meshBasicMaterial color="#05070c" />
      </mesh>

      {/* Crisp multi-magnitude forward starfield */}
      <points geometry={starGeometry}>
        <pointsMaterial
          size={0.14}
          sizeAttenuation
          vertexColors
          transparent
          opacity={0.92}
          depthWrite={false}
        />
      </points>

      {/* Distant shadowed planetary limb & restrained atmospheric crescent */}
      <group position={[17.5, 4.2, -48]}>
        <mesh>
          <sphereGeometry args={[9.2, 36, 36]} />
          <meshStandardMaterial
            color="#0b1018"
            roughness={0.92}
            metalness={0.05}
          />
        </mesh>
        {/* Thin cool-silver/blue sunlit horizon arc */}
        <mesh position={[-0.16, 0.2, 0.14]} rotation={[0.12, -0.3, 0.45]}>
          <ringGeometry args={[9.12, 9.38, 72, 1, 0.75, 1.65]} />
          <meshBasicMaterial
            color="#a6cde6"
            transparent
            opacity={0.42}
            depthWrite={false}
          />
        </mesh>
      </group>

      {/* Subtle exterior vessel prow hull ribs flanking the forward viewport */}
      {([-1, 1] as const).map((side) => (
        <group
          key={`prow-${side}`}
          position={[side * 7.6, 0.72, -10.8]}
          rotation={[0.04, side * -0.14, 0]}
        >
          <mesh material={materials.darkTitanium}>
            <boxGeometry args={[1.4, 0.42, 5.4]} />
          </mesh>
          <mesh
            position={[side * -0.45, 0.24, -0.6]}
            material={materials.brushedTitanium}
          >
            <boxGeometry args={[0.38, 0.08, 4.2]} />
          </mesh>
        </group>
      ))}
    </group>
  );
}

function WorkstationConsole({
  id,
  position,
  rotationY,
  onSelectConsole,
  roomId,
}: {
  readonly id: string;
  readonly position: Vec3Tuple;
  readonly rotationY: number;
  readonly onSelectConsole?: (roomId: RoomId) => void;
  readonly roomId: RoomId;
}) {
  const materials = getVesselMaterials();

  return (
    <SpatialInteractable
      id={id}
      position={position}
      rotation={[0, rotationY, 0]}
      onActivate={onSelectConsole ? () => onSelectConsole(roomId) : undefined}
      disabled={!onSelectConsole}
    >
      {({ hovered }) => (
        <group>
          {/* Anchored stepped base plinth */}
          <mesh position={[0, 0.06, 0]} material={materials.darkTitanium}>
            <boxGeometry args={[2.56, 0.12, 1.1]} />
          </mesh>
          <mesh position={[0, 0.14, 0.02]} material={materials.recessedSlate}>
            <boxGeometry args={[2.38, 0.05, 0.96]} />
          </mesh>
          {/* Matte graphite console chassis */}
          <mesh position={[0, 0.58, 0]} material={materials.graphiteHull}>
            <boxGeometry args={[2.28, 0.84, 0.86]} />
          </mesh>
          {/* Side titanium structural cheeks */}
          <mesh position={[-1.18, 0.58, 0]} material={materials.darkTitanium}>
            <boxGeometry args={[0.12, 0.92, 0.94]} />
          </mesh>
          <mesh position={[1.18, 0.58, 0]} material={materials.darkTitanium}>
            <boxGeometry args={[0.12, 0.92, 0.94]} />
          </mesh>
          {/* Angled brushed titanium desk bezel */}
          <mesh
            position={[0, 1.03, 0.04]}
            rotation={[0.22, 0, 0]}
            material={materials.brushedTitanium}
          >
            <boxGeometry args={[2.42, 0.07, 0.96]} />
          </mesh>
          {/* Recessed dark slate operator touch deck */}
          <mesh
            position={[0, 1.07, 0.05]}
            rotation={[0.22, 0, 0]}
            material={materials.recessedSlate}
          >
            <boxGeometry args={[2.06, 0.03, 0.64]} />
          </mesh>
          {/* Restrained icy-blue status strip */}
          <mesh
            position={[0, 1.09, -0.24]}
            rotation={[0.22, 0, 0]}
            material={hovered ? materials.icyBlueActive : materials.icyBlueSignal}
          >
            <boxGeometry args={[1.65, 0.025, 0.05]} />
          </mesh>
          {/* Low-profile angled reinforced-glass display hood */}
          <mesh
            position={[0, 1.36, -0.36]}
            rotation={[-0.26, 0, 0]}
            material={materials.reinforcedGlass}
          >
            <planeGeometry args={[1.88, 0.42]} />
          </mesh>
          <mesh position={[0, 1.15, -0.4]} material={materials.darkTitanium}>
            <boxGeometry args={[1.96, 0.08, 0.08]} />
          </mesh>
        </group>
      )}
    </SpatialInteractable>
  );
}

/**
 * Enclosed, engineered physical architecture for Deck 02 — Navigation Chamber
 * (`18 m × 6.2 m × 16 m`).
 *
 * Uses bevelled procedural structural geometries (disposed cleanly on unmount)
 * paired exclusively with shared `getVesselMaterials()` (never disposed on
 * room unmount), preserving full spatial graph doorway and console interactivity.
 */
export function NavigationChamberArchitecture({
  roomId,
  onSelectEdge,
  onSelectConsole,
  children,
}: NavigationChamberArchitectureProps) {
  const room = getRoom(roomId);
  const edges = useMemo(() => getEdgesForRoom(roomId), [roomId]);
  const materials = getVesselMaterials();
  const [ox, oy, oz] = room.worldOrigin;

  const { ribGeometry, upperBayPanelGeometry, lowerBayPanelGeometry } = useMemo(
    () => ({
      ribGeometry: createHullRibGeometry(),
      upperBayPanelGeometry: createBevelledWallPanelGeometry(2.38, 3.15, 0.1),
      lowerBayPanelGeometry: createBevelledWallPanelGeometry(2.38, 1.06, 0.12),
    }),
    [],
  );

  useEffect(() => {
    return () => {
      ribGeometry.dispose();
      upperBayPanelGeometry.dispose();
      lowerBayPanelGeometry.dispose();
    };
  }, [ribGeometry, upperBayPanelGeometry, lowerBayPanelGeometry]);

  return (
    <group name={`room-${room.id}-architecture`} position={[ox, oy, oz]}>
      {/* ================================================================= */}
      {/* 0. EXTERIOR DEEP-SPACE VISTA OUTSIDE FORWARD VIEWPORT             */}
      {/* ================================================================= */}
      <ExteriorSpaceBackdrop />

      {/* ================================================================= */}
      {/* 1. LAYERED INDUSTRIAL FLOOR & RECESSED CENTRAL ASTROGATION PIT    */}
      {/* ================================================================= */}

      {/* Continuous sub-floor structural deck at pit depth (y = -0.22) */}
      <mesh position={[0, -0.32, 0]} material={materials.recessedSlate}>
        <boxGeometry args={[18.2, 0.2, 16.2]} />
      </mesh>

      {/* Recessed central circular pit floor & inner pit wall liner */}
      <mesh position={[0, -0.21, 0]} material={materials.graphiteDeckPlate}>
        <cylinderGeometry args={[5.15, 5.15, 0.02, 40]} />
      </mesh>
      <mesh position={[0, -0.11, 0]} material={materials.darkTitanium}>
        <cylinderGeometry args={[5.05, 5.05, 0.22, 40, 1, true]} />
      </mesh>

      {/* Outer perimeter floor deck slabs framing the central recessed pit */}
      <mesh position={[-7.0, -0.11, 0]} material={materials.graphiteDeckPlate}>
        <boxGeometry args={[4.0, 0.22, 16.0]} />
      </mesh>
      <mesh position={[7.0, -0.11, 0]} material={materials.graphiteDeckPlate}>
        <boxGeometry args={[4.0, 0.22, 16.0]} />
      </mesh>
      <mesh position={[0, -0.11, -6.5]} material={materials.graphiteDeckPlate}>
        <boxGeometry args={[10.0, 0.22, 3.0]} />
      </mesh>
      <mesh position={[0, -0.11, 6.5]} material={materials.graphiteDeckPlate}>
        <boxGeometry args={[10.0, 0.22, 3.0]} />
      </mesh>

      {/* Deck plate expansion seam trims */}
      {([-5.0, 5.0] as const).map((xSeam, idx) => (
        <mesh
          key={`deck-seam-x-${idx}`}
          position={[xSeam, 0.005, 0]}
          material={materials.recessedSlate}
        >
          <boxGeometry args={[0.06, 0.01, 15.6]} />
        </mesh>
      ))}

      {/* Chamfered floor-to-wall angled skirting along port & starboard bulkheads */}
      <mesh
        position={[-8.74, 0.16, 0]}
        rotation={[0, 0, -Math.PI / 4]}
        material={materials.darkTitanium}
      >
        <boxGeometry args={[0.42, 0.42, 15.6]} />
      </mesh>
      <mesh
        position={[8.74, 0.16, 0]}
        rotation={[0, 0, Math.PI / 4]}
        material={materials.darkTitanium}
      >
        <boxGeometry args={[0.42, 0.42, 15.6]} />
      </mesh>

      {/* Brushed titanium pit perimeter safety curb & recessed shadow ring */}
      <mesh
        position={[0, -0.01, 0]}
        rotation={[-Math.PI / 2, 0, 0]}
        material={materials.brushedTitanium}
      >
        <ringGeometry args={[5.02, 5.3, 48]} />
      </mesh>
      <mesh
        position={[0, -0.015, 0]}
        rotation={[-Math.PI / 2, 0, 0]}
        material={materials.recessedSlate}
      >
        <ringGeometry args={[5.3, 5.42, 48]} />
      </mesh>

      {/* Recessed central emitter installation pad & radial conduit channels */}
      <mesh position={[0, -0.14, 0]} material={materials.darkTitanium}>
        <cylinderGeometry args={[2.05, 2.24, 0.16, 24]} />
      </mesh>
      <mesh position={[0, -0.04, 0]} material={materials.brushedTitanium}>
        <cylinderGeometry args={[1.82, 1.92, 0.06, 24]} />
      </mesh>
      {CONDUIT_ANGLES.map((angle, idx) => (
        <mesh
          key={`conduit-${idx}`}
          position={[Math.cos(angle) * 3.45, -0.19, Math.sin(angle) * 3.45]}
          rotation={[0, -angle, 0]}
          material={materials.darkTitanium}
        >
          <boxGeometry args={[2.7, 0.03, 0.14]} />
        </mesh>
      ))}

      {/* ================================================================= */}
      {/* 2. RAISED AFT COMMAND LANDING & BALUSTRADE                        */}
      {/* ================================================================= */}

      <mesh position={[0, 0.18, 6.7]} material={materials.graphiteDeckPlate}>
        <boxGeometry args={[17.6, 0.36, 2.6]} />
      </mesh>
      <mesh position={[0, 0.18, 5.39]} material={materials.darkTitanium}>
        <boxGeometry args={[17.6, 0.36, 0.06]} />
      </mesh>
      <mesh position={[0, 0.355, 5.42]} material={materials.brushedTitanium}>
        <boxGeometry args={[17.6, 0.03, 0.12]} />
      </mesh>
      <mesh position={[0, 0.09, 5.14]} material={materials.darkTitanium}>
        <boxGeometry args={[3.8, 0.18, 0.46]} />
      </mesh>
      <mesh position={[0, 0.185, 5.14]} material={materials.brushedTitanium}>
        <boxGeometry args={[3.8, 0.02, 0.44]} />
      </mesh>

      {([-5.1, 5.1] as const).map((xPos, idx) => (
        <group key={`balustrade-${idx}`} position={[xPos, 0.36, 5.46]}>
          <mesh position={[0, 0.88, 0]} material={materials.brushedTitanium}>
            <boxGeometry args={[6.4, 0.05, 0.08]} />
          </mesh>
          <mesh position={[0, 0.46, 0]} material={materials.reinforcedGlass}>
            <planeGeometry args={[6.2, 0.74]} />
          </mesh>
          {([-3.1, 0, 3.1] as const).map((sx, sIdx) => (
            <mesh
              key={`stanchion-${sIdx}`}
              position={[sx, 0.44, 0]}
              material={materials.darkTitanium}
            >
              <boxGeometry args={[0.08, 0.88, 0.09]} />
            </mesh>
          ))}
        </group>
      ))}

      {/* ================================================================= */}
      {/* 3. COMPLETE ENCLOSED PORT, STARBOARD & AFT BULKHEAD WALLS         */}
      {/* ================================================================= */}

      {/* Port (-X) & Starboard (+X) recessed pressure hull backing */}
      <mesh position={[-9.06, 3.1, 0]} material={materials.recessedSlate}>
        <boxGeometry args={[0.16, 6.2, 16.2]} />
      </mesh>
      <mesh position={[9.06, 3.1, 0]} material={materials.recessedSlate}>
        <boxGeometry args={[0.16, 6.2, 16.2]} />
      </mesh>

      {/* Bevelled layered bulkhead armor bays between structural ribs */}
      {BAY_Z_CENTERS.map((zCenter, bayIdx) => (
        <group key={`wall-bay-${bayIdx}`}>
          {/* Port lower & upper bevelled armor plates */}
          <mesh
            geometry={lowerBayPanelGeometry}
            position={[-8.88, 0.88, zCenter]}
            rotation={[0, Math.PI / 2, 0]}
            material={materials.graphiteHull}
          />
          <mesh
            geometry={upperBayPanelGeometry}
            position={[-8.9, 3.32, zCenter]}
            rotation={[0, Math.PI / 2, 0]}
            material={materials.graphiteHull}
          />
          {/* Starboard lower & upper bevelled armor plates */}
          <mesh
            geometry={lowerBayPanelGeometry}
            position={[8.88, 0.88, zCenter]}
            rotation={[0, -Math.PI / 2, 0]}
            material={materials.graphiteHull}
          />
          <mesh
            geometry={upperBayPanelGeometry}
            position={[8.9, 3.32, zCenter]}
            rotation={[0, -Math.PI / 2, 0]}
            material={materials.graphiteHull}
          />
        </group>
      ))}

      {/* Continuous brushed titanium horizontal service belt rails */}
      <mesh position={[-8.78, 1.54, 0]} material={materials.brushedTitanium}>
        <boxGeometry args={[0.1, 0.08, 15.6]} />
      </mesh>
      <mesh position={[8.78, 1.54, 0]} material={materials.brushedTitanium}>
        <boxGeometry args={[0.1, 0.08, 15.6]} />
      </mesh>

      {/* Aft (+Z) complete rear pressure bulkhead behind the landing */}
      <mesh position={[0, 3.1, 8.06]} material={materials.recessedSlate}>
        <boxGeometry args={[18.2, 6.2, 0.16]} />
      </mesh>
      <mesh position={[0, 3.18, 7.9]} material={materials.graphiteHull}>
        <boxGeometry args={[5.4, 5.4, 0.18]} />
      </mesh>
      <mesh position={[-7.1, 3.18, 7.9]} material={materials.graphiteHull}>
        <boxGeometry args={[3.4, 5.4, 0.18]} />
      </mesh>
      <mesh position={[7.1, 3.18, 7.9]} material={materials.graphiteHull}>
        <boxGeometry args={[3.4, 5.4, 0.18]} />
      </mesh>
      <mesh position={[0, 5.35, 7.82]} material={materials.darkTitanium}>
        <boxGeometry args={[17.8, 0.42, 0.28]} />
      </mesh>
      <mesh position={[0, 1.82, 7.78]} material={materials.brushedTitanium}>
        <boxGeometry args={[5.3, 0.08, 0.08]} />
      </mesh>

      {/* ================================================================= */}
      {/* 4. PANORAMIC REINFORCED-GLASS FORWARD VIEWPORT (z = -8.0)         */}
      {/* ================================================================= */}

      {/* Lower sloped forward bulkhead sill */}
      <mesh position={[0, 0.62, -7.86]} material={materials.graphiteHull}>
        <boxGeometry args={[18.0, 1.24, 0.36]} />
      </mesh>
      <mesh
        position={[0, 1.32, -7.76]}
        rotation={[0.24, 0, 0]}
        material={materials.brushedTitanium}
      >
        <boxGeometry args={[16.8, 0.1, 0.48]} />
      </mesh>
      {/* Upper forward header bulkhead & recessed viewport valence */}
      <mesh position={[0, 5.56, -7.86]} material={materials.graphiteHull}>
        <boxGeometry args={[18.0, 1.28, 0.36]} />
      </mesh>
      <mesh position={[0, 4.92, -7.78]} material={materials.darkTitanium}>
        <boxGeometry args={[16.8, 0.18, 0.42]} />
      </mesh>
      {/* Flanking structural forward corner piers with chamfered inner cheeks */}
      <mesh position={[-8.2, 3.1, -7.82]} material={materials.darkTitanium}>
        <boxGeometry args={[1.6, 6.2, 0.48]} />
      </mesh>
      <mesh position={[8.2, 3.1, -7.82]} material={materials.darkTitanium}>
        <boxGeometry args={[1.6, 6.2, 0.48]} />
      </mesh>
      <mesh position={[-7.36, 3.14, -7.78]} material={materials.brushedTitanium}>
        <boxGeometry args={[0.1, 3.58, 0.32]} />
      </mesh>
      <mesh position={[7.36, 3.14, -7.78]} material={materials.brushedTitanium}>
        <boxGeometry args={[0.1, 3.58, 0.32]} />
      </mesh>

      {/* Single-plane crystal-clear dark-tinted reinforced spacecraft glass */}
      <mesh position={[0, 3.14, -7.92]} material={materials.reinforcedGlass}>
        <planeGeometry args={[14.7, 3.52]} />
      </mesh>

      {/* Symmetrical profiled titanium mullions preserving open center view */}
      {([-4.6, 4.6] as const).map((mx, idx) => (
        <group key={`mullion-${idx}`} position={[mx, 3.14, -7.84]}>
          <mesh material={materials.darkTitanium}>
            <boxGeometry args={[0.24, 3.6, 0.3]} />
          </mesh>
          <mesh position={[0, 0, 0.15]} material={materials.brushedTitanium}>
            <boxGeometry args={[0.09, 3.56, 0.04]} />
          </mesh>
        </group>
      ))}
      {/* Upper horizontal viewport transom */}
      <mesh position={[0, 4.38, -7.84]} material={materials.brushedTitanium}>
        <boxGeometry args={[14.7, 0.07, 0.16]} />
      </mesh>

      {/* ================================================================= */}
      {/* 5. ENCLOSED COFFERED CEILING, BEVELLED RIBS & RECESSED LIGHTING   */}
      {/* ================================================================= */}

      {/* Solid enclosed upper hull ceiling deck */}
      <mesh position={[0, 6.26, 0]} material={materials.recessedSlate}>
        <boxGeometry args={[18.2, 0.16, 16.2]} />
      </mesh>

      {/* Longitudinal structural ceiling spine girders & recessed light baffles */}
      {([-4.8, 4.8] as const).map((gx, idx) => (
        <group key={`girder-${idx}`} position={[gx, 5.96, 0]}>
          {/* Outer housing side cheeks forming a recessed fixture channel */}
          <mesh position={[-0.18, 0, 0]} material={materials.darkTitanium}>
            <boxGeometry args={[0.12, 0.44, 15.8]} />
          </mesh>
          <mesh position={[0.18, 0, 0]} material={materials.darkTitanium}>
            <boxGeometry args={[0.12, 0.44, 15.8]} />
          </mesh>
          <mesh position={[0, 0.12, 0]} material={materials.recessedSlate}>
            <boxGeometry args={[0.28, 0.18, 15.8]} />
          </mesh>
          {/* Recessed cool-white architectural light diffuser inside the channel */}
          <mesh position={[0, -0.08, 0]} material={materials.whiteTaskLight}>
            <boxGeometry args={[0.16, 0.03, 13.6]} />
          </mesh>
        </group>
      ))}

      {/* Continuous bevelled structural ribs sweeping from walls into ceiling */}
      {RIB_Z_POSITIONS.map((zPos, idx) => (
        <group key={`rib-${idx}`} position={[0, 0, zPos]}>
          {/* Port bevelled arched rib */}
          <mesh
            geometry={ribGeometry}
            position={[-8.95, 0, 0]}
            material={materials.darkTitanium}
          />
          {/* Starboard mirrored bevelled arched rib */}
          <mesh
            geometry={ribGeometry}
            position={[8.95, 0, 0]}
            scale={[-1, 1, 1]}
            material={materials.darkTitanium}
          />
          {/* Central overhead transverse ceiling truss bridging port & starboard ribs */}
          <mesh position={[0, 5.94, 0]} material={materials.darkTitanium}>
            <boxGeometry args={[10.4, 0.36, 0.32]} />
          </mesh>
          <mesh position={[0, 5.75, 0]} material={materials.brushedTitanium}>
            <boxGeometry args={[10.2, 0.04, 0.14]} />
          </mesh>
        </group>
      ))}

      {/* Recessed central ceiling coffer ring & sensor brackets above emitter */}
      <mesh
        position={[0, 6.08, 0]}
        rotation={[Math.PI / 2, 0, 0]}
        material={materials.darkTitanium}
      >
        <ringGeometry args={[3.9, 4.35, 48]} />
      </mesh>
      <mesh
        position={[0, 6.13, 0]}
        rotation={[Math.PI / 2, 0, 0]}
        material={materials.whiteTaskLight}
      >
        <ringGeometry args={[3.72, 3.84, 48]} />
      </mesh>

      {/* ================================================================= */}
      {/* 6. FLANKING ASTROGATION WORKSTATIONS                              */}
      {/* ================================================================= */}

      <WorkstationConsole
        id="console-nav-port"
        position={[-6.1, 0, -4.1]}
        rotationY={0.44}
        roomId={room.id}
        onSelectConsole={onSelectConsole}
      />
      <WorkstationConsole
        id="console-nav-starboard"
        position={[6.1, 0, -4.1]}
        rotationY={-0.44}
        roomId={room.id}
        onSelectConsole={onSelectConsole}
      />

      {/* ================================================================= */}
      {/* 7. MECHANICAL DOORWAY ALCOVES (GRAPH-DRIVEN NAVIGATION)           */}
      {/* ================================================================= */}

      {edges.slice(0, DOOR_ALCOVE_SLOTS.length).map((edge, idx) => {
        const slot = DOOR_ALCOVE_SLOTS[idx];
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
                {/* Recessed mechanical bulkhead surround */}
                <mesh position={[0, 0, -0.04]} material={materials.darkTitanium}>
                  <boxGeometry args={[2.56, 3.12, 0.34]} />
                </mesh>
                {/* Deep alcove reveal */}
                <mesh
                  position={[0, -0.04, 0.04]}
                  material={materials.recessedSlate}
                >
                  <boxGeometry args={[2.16, 2.86, 0.24]} />
                </mesh>
                {/* Split double-leaf matte graphite blast doors */}
                <mesh
                  position={[-0.51, -0.05, 0.09]}
                  material={materials.graphiteHull}
                >
                  <boxGeometry args={[0.98, 2.74, 0.14]} />
                </mesh>
                <mesh
                  position={[0.51, -0.05, 0.09]}
                  material={materials.graphiteHull}
                >
                  <boxGeometry args={[0.98, 2.74, 0.14]} />
                </mesh>
                {/* Brushed titanium central interlock seam */}
                <mesh
                  position={[0, -0.05, 0.17]}
                  material={materials.brushedTitanium}
                >
                  <boxGeometry args={[0.05, 2.74, 0.03]} />
                </mesh>
                {/* Restrained icy-blue status header bar */}
                <mesh
                  position={[0, 1.42, 0.14]}
                  material={
                    hovered ? materials.icyBlueActive : materials.icyBlueSignal
                  }
                >
                  <boxGeometry args={[1.64, 0.055, 0.04]} />
                </mesh>
              </group>
            )}
          </SpatialInteractable>
        );
      })}

      {/* Central emitter table & holographic projection slot */}
      {children}
    </group>
  );
}
