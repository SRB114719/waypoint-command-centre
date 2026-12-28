import { OrbitControls } from "@react-three/drei";
import { useFrame, useThree } from "@react-three/fiber";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { PerspectiveCamera, Vector3 } from "three";
import type { OrbitControls as OrbitControlsImpl } from "three-stdlib";
import { usePreferences } from "../../contexts/PreferencesContext";
import {
  getRoom,
  setRuntimePointerNdc,
  spatialRuntime,
  spatialStore,
  useSpatialSelector,
} from "../../spatial";
import {
  computeParallaxOffset,
  DEFAULT_DAMPING_SPEED,
  MAX_CAMERA_FRAME_DELTA,
  stepCameraMotion,
} from "./cameraMath";

export interface CameraDirectorProps {
  /** Disables camera updates when false (defaults to true). */
  readonly enabled?: boolean;
  /** Enables Drei OrbitControls on spatial nodes with `allowOrbit: true`. */
  readonly orbitInteractive?: boolean;
  /** Optional exponential damping speed override. */
  readonly dampingSpeed?: number;
}

const FOV_PROJECTION_EPSILON = 1e-4;
const PARALLAX_DAMPING_SPEED = 4.5;

/**
 * Characterless third-person cinematic camera controller for the persistent
 * spacecraft Canvas.
 *
 * Ownership between programmatic camera damping and user OrbitControls is
 * strictly mutually exclusive:
 * - While transitioning or damping programmatically (including `setConsoleOpen`
 *   adjustments), OrbitControls is unmounted so Three.js clamping and internal
 *   damping cannot interfere with or jump the camera.
 * - Only after position, look-at target, and FOV settle on an `allowOrbit` node
 *   does a fresh OrbitControls instance mount (guaranteeing zero stale private
 *   `sphericalDelta`/`panOffset` state), initialized to `spatialRuntime.cameraLookAt`.
 * - While OrbitControls is mounted, `CameraDirector` only mirrors live camera
 *   and target coordinates into `spatialRuntime` so subsequent programmatic
 *   transitions begin from the actual orbited pose.
 */
export function CameraDirector({
  enabled = true,
  orbitInteractive = false,
  dampingSpeed = DEFAULT_DAMPING_SPEED,
}: CameraDirectorProps) {
  const { camera } = useThree();
  const { effectiveReducedMotion } = usePreferences();

  // Subscribe strictly to primitive discrete slices to prevent redundant renders.
  const activeRoomId = useSpatialSelector((s) => s.activeRoomId);
  const transitionStatus = useSpatialSelector((s) => s.transitionStatus);
  const consoleOpen = useSpatialSelector((s) => s.consoleOpen);
  const activePlanetSlug = useSpatialSelector((s) => s.activePlanetSlug);

  const activeRoom = getRoom(activeRoomId);
  const orbitAllowedForNode =
    enabled &&
    orbitInteractive &&
    activeRoom.allowOrbit &&
    !effectiveReducedMotion;

  // Uniquely identifies the current programmatic camera target context.
  // Changing room, console state, or focused planet synchronously marks orbit
  // as unsettled so OrbitControls unmounts immediately before damping begins.
  const controlKey = `${activeRoomId}:${consoleOpen ? 1 : 0}:${activePlanetSlug ?? ""}`;
  const [orbitSettleState, setOrbitSettleState] = useState<{
    readonly key: string;
    readonly settled: boolean;
  }>({ key: controlKey, settled: false });

  if (orbitSettleState.key !== controlKey) {
    setOrbitSettleState({ key: controlKey, settled: false });
  }

  const isSettledForCurrentKey =
    orbitSettleState.key === controlKey && orbitSettleState.settled;
  const mountOrbitControls =
    orbitAllowedForNode &&
    transitionStatus === "idle" &&
    isSettledForCurrentKey;

  const controlsRef = useRef<OrbitControlsImpl | null>(null);

  // Preallocated scratch buffers reused across frames (zero per-frame GC).
  const lookAtVecRef = useRef(new Vector3());
  const desiredParallaxRef = useRef<[number, number, number]>([0, 0, 0]);
  const smoothedParallaxRef = useRef<[number, number, number]>([0, 0, 0]);

  // Synchronous refs read inside `useFrame` without re-registering callbacks.
  const activeRoomRef = useRef(activeRoom);
  const reducedMotionRef = useRef(effectiveReducedMotion);
  const enabledRef = useRef(enabled);
  const orbitAllowedRef = useRef(orbitAllowedForNode);
  const mountOrbitControlsRef = useRef(mountOrbitControls);
  const controlKeyRef = useRef(controlKey);
  const settledFlagRef = useRef(isSettledForCurrentKey);
  const dampingSpeedRef = useRef(dampingSpeed);

  activeRoomRef.current = activeRoom;
  reducedMotionRef.current = effectiveReducedMotion;
  enabledRef.current = enabled;
  orbitAllowedRef.current = orbitAllowedForNode;
  mountOrbitControlsRef.current = mountOrbitControls;
  controlKeyRef.current = controlKey;
  settledFlagRef.current = isSettledForCurrentKey;
  dampingSpeedRef.current = dampingSpeed;

  // Snap camera immediately on mount to the current `spatialRuntime` pose so
  // there is never an unintended initial fly-in from world origin `(0, 0, 0)`.
  useLayoutEffect(() => {
    camera.position.set(
      spatialRuntime.cameraPosition[0],
      spatialRuntime.cameraPosition[1],
      spatialRuntime.cameraPosition[2],
    );
    lookAtVecRef.current.set(
      spatialRuntime.cameraLookAt[0],
      spatialRuntime.cameraLookAt[1],
      spatialRuntime.cameraLookAt[2],
    );
    camera.lookAt(lookAtVecRef.current);

    if (
      camera instanceof PerspectiveCamera &&
      Number.isFinite(spatialRuntime.targetFov) &&
      Math.abs(camera.fov - spatialRuntime.targetFov) > FOV_PROJECTION_EPSILON
    ) {
      camera.fov = spatialRuntime.targetFov;
      camera.updateProjectionMatrix();
    }
  }, [camera]);

  // Synchronize newly mounted OrbitControls target to the settled spatial
  // look-at coordinates before Drei's first frame update (without calling an
  // extra `controls.update()` that could clamp mid-transition).
  useLayoutEffect(() => {
    if (!mountOrbitControls || !controlsRef.current) {
      return;
    }
    controlsRef.current.target.set(
      spatialRuntime.cameraLookAt[0],
      spatialRuntime.cameraLookAt[1],
      spatialRuntime.cameraLookAt[2],
    );
  }, [mountOrbitControls, controlKey]);

  // Passive window pointer-move listener for subtle characterless parallax.
  // Never intercepts DOM events, scrolling, or triggers React state updates.
  useEffect(() => {
    if (effectiveReducedMotion || !enabled) {
      setRuntimePointerNdc(0, 0);
      return;
    }

    const handlePointerMove = (event: PointerEvent) => {
      const width = window.innerWidth || 1;
      const height = window.innerHeight || 1;
      const nx = (event.clientX / width) * 2 - 1;
      const ny = (event.clientY / height) * 2 - 1;
      setRuntimePointerNdc(nx, ny);
    };

    const handleWindowBlur = () => {
      setRuntimePointerNdc(0, 0);
    };

    window.addEventListener("pointermove", handlePointerMove, { passive: true });
    window.addEventListener("blur", handleWindowBlur);

    return () => {
      window.removeEventListener("pointermove", handlePointerMove);
      window.removeEventListener("blur", handleWindowBlur);
      setRuntimePointerNdc(0, 0);
    };
  }, [effectiveReducedMotion, enabled]);

  useFrame((_, delta) => {
    if (!enabledRef.current) {
      return;
    }

    // Mutually exclusive OrbitControls ownership: when OrbitControls is mounted
    // at rest, CameraDirector never mutates camera transforms and only mirrors
    // the live orbited pose into `spatialRuntime` for future transitions.
    if (mountOrbitControlsRef.current) {
      const controls = controlsRef.current;
      spatialRuntime.cameraPosition[0] = camera.position.x;
      spatialRuntime.cameraPosition[1] = camera.position.y;
      spatialRuntime.cameraPosition[2] = camera.position.z;
      if (controls) {
        spatialRuntime.cameraLookAt[0] = controls.target.x;
        spatialRuntime.cameraLookAt[1] = controls.target.y;
        spatialRuntime.cameraLookAt[2] = controls.target.z;
      }
      return;
    }

    const snap = spatialStore.getSnapshot();
    const room = activeRoomRef.current;
    const positionAlreadySnapped =
      spatialRuntime.cameraPosition[0] === spatialRuntime.targetPosition[0] &&
      spatialRuntime.cameraPosition[1] === spatialRuntime.targetPosition[1] &&
      spatialRuntime.cameraPosition[2] === spatialRuntime.targetPosition[2] &&
      spatialRuntime.cameraLookAt[0] === spatialRuntime.targetLookAt[0] &&
      spatialRuntime.cameraLookAt[1] === spatialRuntime.targetLookAt[1] &&
      spatialRuntime.cameraLookAt[2] === spatialRuntime.targetLookAt[2];
    const instant =
      reducedMotionRef.current ||
      (snap.transitionMode === "instant" &&
        (snap.transitionStatus === "transitioning" || positionAlreadySnapped));
    const currentFov =
      camera instanceof PerspectiveCamera
        ? camera.fov
        : spatialRuntime.targetFov;

    // Always step toward `spatialRuntime.target*` even when `transitionStatus`
    // is `"idle"`, because `setConsoleOpen()` updates targets without setting
    // `transitionStatus` to `"transitioning"`.
    const step = stepCameraMotion({
      cameraPosition: spatialRuntime.cameraPosition,
      cameraLookAt: spatialRuntime.cameraLookAt,
      targetPosition: spatialRuntime.targetPosition,
      targetLookAt: spatialRuntime.targetLookAt,
      currentFov,
      targetFov: spatialRuntime.targetFov,
      transitionProgress: spatialRuntime.transitionProgress,
      deltaSeconds: delta,
      instant,
      dampingSpeed: dampingSpeedRef.current,
    });

    spatialRuntime.transitionProgress = step.transitionProgress;

    // Apply subtle parallax only when resting in a non-orbiting room with
    // console closed and reduced motion disabled.
    const parallaxAllowed =
      !reducedMotionRef.current &&
      snap.transitionStatus === "idle" &&
      !snap.consoleOpen &&
      !orbitAllowedRef.current &&
      step.arrived;

    const desiredParallax = desiredParallaxRef.current;
    const smoothedParallax = smoothedParallaxRef.current;

    if (parallaxAllowed) {
      computeParallaxOffset(
        spatialRuntime.pointerNdc,
        room.establishingCamera.parallaxScale,
        desiredParallax,
      );
    } else {
      desiredParallax[0] = 0;
      desiredParallax[1] = 0;
      desiredParallax[2] = 0;
    }

    if (instant || reducedMotionRef.current) {
      smoothedParallax[0] = 0;
      smoothedParallax[1] = 0;
      smoothedParallax[2] = 0;
    } else {
      const clampedDt = Math.max(0, Math.min(delta, MAX_CAMERA_FRAME_DELTA));
      const pAlpha = 1 - Math.exp(-clampedDt * PARALLAX_DAMPING_SPEED);
      smoothedParallax[0] += (desiredParallax[0] - smoothedParallax[0]) * pAlpha;
      smoothedParallax[1] += (desiredParallax[1] - smoothedParallax[1]) * pAlpha;
      smoothedParallax[2] += (desiredParallax[2] - smoothedParallax[2]) * pAlpha;
    }

    camera.position.set(
      spatialRuntime.cameraPosition[0] + smoothedParallax[0],
      spatialRuntime.cameraPosition[1] + smoothedParallax[1],
      spatialRuntime.cameraPosition[2] + smoothedParallax[2],
    );

    lookAtVecRef.current.set(
      spatialRuntime.cameraLookAt[0],
      spatialRuntime.cameraLookAt[1],
      spatialRuntime.cameraLookAt[2],
    );
    camera.lookAt(lookAtVecRef.current);

    if (
      camera instanceof PerspectiveCamera &&
      Math.abs(camera.fov - step.fov) > FOV_PROJECTION_EPSILON
    ) {
      camera.fov = step.fov;
      camera.updateProjectionMatrix();
    }

    if (step.arrived) {
      if (snap.transitionStatus === "transitioning") {
        spatialStore.completeTransition();
      }
      if (orbitAllowedRef.current && !settledFlagRef.current) {
        settledFlagRef.current = true;
        setOrbitSettleState({ key: controlKeyRef.current, settled: true });
      }
    }
  });

  if (!mountOrbitControls) {
    return null;
  }

  return (
    <OrbitControls
      ref={controlsRef}
      enableDamping
      dampingFactor={0.07}
      minDistance={2.8}
      maxDistance={64}
      maxPolarAngle={Math.PI * 0.49}
    />
  );
}
