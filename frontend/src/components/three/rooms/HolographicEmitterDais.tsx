import { useFrame } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import { ExtrudeGeometry, Path, Shape, type Group } from "three";
import { usePreferences } from "../../../contexts/PreferencesContext";
import { getVesselMaterials } from "../materials/vesselMaterials";
import { CHAMBER_HOLO_CENTER_Y } from "./galaxyLayout";

/**
 * Matches the 8 radial deck conduit angles in `NavigationChamberArchitecture`
 * so every structural buttress fin locks cleanly into its floor conduit channel.
 */
const BUTTRESS_ANGLES: readonly number[] = [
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
 * Four symmetrical operator console wedges placed on the diagonal axes
 * (`45°, 135°, 225°, 315°`) around the machined titanium control ring.
 */
const CONSOLE_WEDGE_ANGLES: readonly number[] = [
  Math.PI / 4,
  (3 * Math.PI) / 4,
  (5 * Math.PI) / 4,
  (7 * Math.PI) / 4,
];

const CARDINAL_ANGLES: readonly number[] = [
  0,
  Math.PI / 2,
  Math.PI,
  (3 * Math.PI) / 2,
];

/**
 * Creates a regular octagonal `Shape` in the XY plane rotated by `Math.PI / 8`
 * so flat faces align with cardinal and diagonal axes cleanly.
 */
function createOctagonShape(radius: number): Shape {
  const shape = new Shape();
  const sides = 8;
  for (let i = 0; i < sides; i++) {
    const angle = (i / sides) * Math.PI * 2 + Math.PI / 8;
    const x = Math.cos(angle) * radius;
    const y = Math.sin(angle) * radius;
    if (i === 0) {
      shape.moveTo(x, y);
    } else {
      shape.lineTo(x, y);
    }
  }
  shape.closePath();
  return shape;
}

/**
 * Builds a bevelled octagonal prism centered vertically around Y = 0
 * (extruded along Z then rotated onto the XZ deck plane).
 */
function createOctagonalPlinthGeometry(
  radius: number,
  height: number,
  bevelSize = 0.035,
): ExtrudeGeometry {
  const shape = createOctagonShape(radius);
  const geometry = new ExtrudeGeometry(shape, {
    depth: height,
    bevelEnabled: true,
    bevelThickness: bevelSize,
    bevelSize,
    bevelSegments: 2,
  });
  geometry.rotateX(-Math.PI / 2);
  geometry.computeVertexNormals();
  return geometry;
}

/**
 * Builds a machined octagonal ring deck with a circular optical aperture hole.
 */
function createControlRingGeometry(
  outerRadius: number,
  innerRadius: number,
  height: number,
): ExtrudeGeometry {
  const shape = createOctagonShape(outerRadius);
  const hole = new Path();
  hole.absarc(0, 0, innerRadius, 0, Math.PI * 2, true);
  shape.holes.push(hole);

  const geometry = new ExtrudeGeometry(shape, {
    depth: height,
    bevelEnabled: true,
    bevelThickness: 0.025,
    bevelSize: 0.025,
    bevelSegments: 2,
    curveSegments: 32,
  });
  geometry.rotateX(-Math.PI / 2);
  geometry.computeVertexNormals();
  return geometry;
}

/**
 * Builds a single radial structural buttress fin profile spanning from the
 * recessed floor mounting pad (`x = 1.84`) inward and upward (`x = 1.28, y = 0.76`)
 * to brace the underside of the machined titanium control ring.
 */
function createButtressFinGeometry(): ExtrudeGeometry {
  const shape = new Shape();
  shape.moveTo(1.24, 0.0);
  shape.lineTo(1.86, 0.0);
  shape.lineTo(1.86, 0.14);
  shape.lineTo(1.56, 0.62);
  shape.lineTo(1.44, 0.76);
  shape.lineTo(1.24, 0.76);
  shape.closePath();

  const geometry = new ExtrudeGeometry(shape, {
    depth: 0.12,
    bevelEnabled: true,
    bevelThickness: 0.018,
    bevelSize: 0.018,
    bevelSegments: 2,
  });
  geometry.translate(0, 0, -0.06);
  geometry.computeVertexNormals();
  return geometry;
}

/**
 * Physically engineered central astrogation emitter dais for Deck 02 —
 * Navigation Chamber.
 *
 * Seated flush onto the recessed pit mounting pad (`y = -0.01`, `r = 1.82 m`)
 * and aligned with the 8 radial deck conduits so the hardware reads as real
 * industrial spacecraft equipment even with holograms disabled.
 *
 * Lifecycle:
 * - Uses shared `getVesselMaterials()` exclusively (never disposes shared materials).
 * - Disposes its locally created procedural `ExtrudeGeometry` instances on unmount.
 */
export function HolographicEmitterDais() {
  const materials = getVesselMaterials();
  const { effectiveReducedMotion } = usePreferences();
  const outerReticleRef = useRef<Group>(null);

  const { lowerPlinthGeom, mainPlinthGeom, controlRingGeom, buttressGeom } =
    useMemo(
      () => ({
        lowerPlinthGeom: createOctagonalPlinthGeometry(1.68, 0.14, 0.03),
        mainPlinthGeom: createOctagonalPlinthGeometry(1.46, 0.44, 0.035),
        controlRingGeom: createControlRingGeometry(1.62, 1.12, 0.075),
        buttressGeom: createButtressFinGeometry(),
      }),
      [],
    );

  useEffect(() => {
    return () => {
      lowerPlinthGeom.dispose();
      mainPlinthGeom.dispose();
      controlRingGeom.dispose();
      buttressGeom.dispose();
    };
  }, [lowerPlinthGeom, mainPlinthGeom, controlRingGeom, buttressGeom]);

  useFrame((_, delta) => {
    if (effectiveReducedMotion || !outerReticleRef.current) return;
    outerReticleRef.current.rotation.y += Math.min(delta, 0.05) * 0.14;
  });

  return (
    <group name="navigation-holo-emitter-dais">
      {/* ================================================================= */}
      {/* A. MAIN FOUNDATION — STEPPED OCTAGONAL PLINTH & RADIAL BUTTRESSES */}
      {/* ================================================================= */}

      {/* Lower chamfered dark-titanium anchor base seated on mounting pad (y = -0.01) */}
      <mesh
        geometry={lowerPlinthGeom}
        position={[0, 0.02, 0]}
        material={materials.darkTitanium}
      />

      {/* Recessed dark-slate waist reveal separating anchor base from pedestal */}
      <mesh position={[0, 0.22, 0]} material={materials.recessedSlate}>
        <cylinderGeometry args={[1.36, 1.44, 0.09, 8]} />
      </mesh>

      {/* Main stepped octagonal matte-graphite pedestal housing */}
      <mesh
        geometry={mainPlinthGeom}
        position={[0, 0.28, 0]}
        material={materials.graphiteHull}
      />

      {/* Upper dark-titanium collar supporting the cantilevered control ring */}
      <mesh position={[0, 0.75, 0]} material={materials.darkTitanium}>
        <cylinderGeometry args={[1.48, 1.38, 0.06, 24]} />
      </mesh>

      {/* 8 radial dark-titanium structural buttress fins aligned with deck conduits */}
      {BUTTRESS_ANGLES.map((angle, idx) => (
        <group key={`buttress-${idx}`} rotation={[0, -angle, 0]}>
          <mesh
            geometry={buttressGeom}
            position={[0, -0.01, 0]}
            material={materials.darkTitanium}
          />
          {/* Machined brushed-titanium foot anchor plate */}
          <mesh
            position={[1.82, 0.025, 0]}
            material={materials.brushedTitanium}
          >
            <boxGeometry args={[0.18, 0.05, 0.2]} />
          </mesh>
        </group>
      ))}

      {/* ================================================================= */}
      {/* B. OPERATOR CONTROL RING & FOUR ANGLED CONSOLE WEDGES             */}
      {/* ================================================================= */}

      {/* Machined brushed-titanium octagonal perimeter ring deck */}
      <mesh
        geometry={controlRingGeom}
        position={[0, 0.79, 0]}
        material={materials.brushedTitanium}
      />

      {/* Four angled operator console wedges around the ring perimeter */}
      {CONSOLE_WEDGE_ANGLES.map((angle, idx) => (
        <group key={`console-wedge-${idx}`} rotation={[0, -angle, 0]}>
          <group position={[1.56, 0.83, 0]} rotation={[0, 0, -0.34]}>
            {/* Console wedge structural housing */}
            <mesh material={materials.darkTitanium}>
              <boxGeometry args={[0.42, 0.08, 0.68]} />
            </mesh>
            {/* Recessed dark-slate tactile control plate */}
            <mesh
              position={[0.02, 0.042, 0]}
              material={materials.recessedSlate}
            >
              <boxGeometry args={[0.3, 0.016, 0.54]} />
            </mesh>
            {/* Restrained icy-blue instrumentation micro-indicator */}
            <mesh
              position={[-0.14, 0.048, 0]}
              material={materials.icyBlueSignal}
            >
              <boxGeometry args={[0.024, 0.012, 0.34]} />
            </mesh>
          </group>
        </group>
      ))}

      {/* ================================================================= */}
      {/* C. RECESSED OPTICAL EMITTER APERTURE & CONTAINMENT COLLAR         */}
      {/* ================================================================= */}

      {/* Recessed dark-slate emitter well floor */}
      <mesh position={[0, 0.75, 0]} material={materials.recessedSlate}>
        <cylinderGeometry args={[1.14, 1.14, 0.05, 32]} />
      </mesh>

      {/* Outer stepped dark-titanium aperture flange */}
      <mesh
        position={[0, 0.79, 0]}
        rotation={[-Math.PI / 2, 0, 0]}
        material={materials.darkTitanium}
      >
        <ringGeometry args={[0.92, 1.14, 48]} />
      </mesh>

      {/* Mid machined brushed-titanium focusing collar */}
      <mesh position={[0, 0.8, 0]} material={materials.brushedTitanium}>
        <cylinderGeometry args={[0.84, 0.88, 0.05, 32, 1, true]} />
      </mesh>
      <mesh
        position={[0, 0.825, 0]}
        rotation={[-Math.PI / 2, 0, 0]}
        material={materials.brushedTitanium}
      >
        <ringGeometry args={[0.68, 0.84, 48]} />
      </mesh>

      {/* 4 cardinal optical alignment lugs inside the emitter well */}
      {CARDINAL_ANGLES.map((angle, idx) => (
        <mesh
          key={`emitter-lug-${idx}`}
          position={[Math.cos(angle) * 0.94, 0.82, Math.sin(angle) * 0.94]}
          rotation={[0, -angle, 0]}
          material={materials.darkTitanium}
        >
          <boxGeometry args={[0.24, 0.06, 0.1]} />
        </mesh>
      ))}

      {/* Inner dark-titanium emitter lens bezel */}
      <mesh position={[0, 0.8, 0]} material={materials.darkTitanium}>
        <cylinderGeometry args={[0.48, 0.54, 0.07, 32]} />
      </mesh>

      {/* Deep recessed optical backing & dark-glass emitter dome */}
      <mesh position={[0, 0.838, 0]} material={materials.recessedSlate}>
        <cylinderGeometry args={[0.37, 0.37, 0.015, 24]} />
      </mesh>
      <mesh position={[0, 0.81, 0]} material={materials.reinforcedGlass}>
        <sphereGeometry
          args={[0.38, 28, 16, 0, Math.PI * 2, 0, Math.PI * 0.46]}
        />
      </mesh>

      {/* Subtle recessed icy-blue collimation ring tucked inside the aperture */}
      <mesh
        position={[0, 0.84, 0]}
        rotation={[-Math.PI / 2, 0, 0]}
        material={materials.icyBlueSignal}
      >
        <torusGeometry args={[0.74, 0.014, 10, 48]} />
      </mesh>

      {/* Low-profile transparent reinforced-glass containment collar & titanium lip */}
      <mesh position={[0, 0.94, 0]} material={materials.reinforcedGlass}>
        <cylinderGeometry args={[1.04, 1.1, 0.18, 32, 1, true]} />
      </mesh>
      <mesh
        position={[0, 1.03, 0]}
        rotation={[-Math.PI / 2, 0, 0]}
        material={materials.brushedTitanium}
      >
        <torusGeometry args={[1.04, 0.013, 8, 48]} />
      </mesh>

      {/* ================================================================= */}
      {/* D. PRECISION CENTRAL PROJECTION RETICLE (y = 1.65 m)              */}
      {/* ================================================================= */}

      <group position={[0, CHAMBER_HOLO_CENTER_Y, 0]}>
        {/* Compact central calibration hub spindle */}
        <mesh material={materials.brushedTitanium}>
          <cylinderGeometry args={[0.042, 0.042, 0.14, 16]} />
        </mesh>
        <mesh position={[0, 0.08, 0]} material={materials.darkTitanium}>
          <cylinderGeometry args={[0.02, 0.042, 0.04, 16]} />
        </mesh>
        <mesh position={[0, -0.08, 0]} material={materials.darkTitanium}>
          <cylinderGeometry args={[0.042, 0.02, 0.04, 16]} />
        </mesh>

        {/* Slowly rotating horizontal calibration reticle & cardinal ticks */}
        <group ref={outerReticleRef}>
          <mesh
            rotation={[-Math.PI / 2, 0, 0]}
            material={materials.icyBlueSignal}
          >
            <ringGeometry args={[0.31, 0.335, 48]} />
          </mesh>
          {CARDINAL_ANGLES.map((angle, idx) => (
            <mesh
              key={`reticle-tick-${idx}`}
              position={[Math.cos(angle) * 0.365, 0, Math.sin(angle) * 0.365]}
              rotation={[0, -angle, 0]}
              material={materials.brushedTitanium}
            >
              <boxGeometry args={[0.065, 0.008, 0.014]} />
            </mesh>
          ))}
        </group>

        {/* Static inclined inner precision gyro ring */}
        <mesh
          rotation={[0.42, 0.3, 0]}
          material={materials.icyBlueSignal}
        >
          <torusGeometry args={[0.19, 0.007, 8, 40]} />
        </mesh>
      </group>
    </group>
  );
}
