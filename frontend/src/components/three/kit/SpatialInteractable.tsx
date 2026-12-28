import type { ThreeEvent } from "@react-three/fiber";
import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import {
  setRuntimeHoveredInteractable,
  spatialRuntime,
  type Vec3Tuple,
} from "../../../spatial";

export interface SpatialInteractableRenderState {
  readonly hovered: boolean;
  readonly disabled: boolean;
}

export interface SpatialInteractableProps {
  readonly id: string;
  readonly position?: Vec3Tuple;
  readonly rotation?: Vec3Tuple;
  readonly disabled?: boolean;
  readonly onActivate?: () => void;
  readonly onHoverChange?: (hovered: boolean) => void;
  readonly children:
    | ReactNode
    | ((state: SpatialInteractableRenderState) => ReactNode);
}

const activeHoverIds = new Set<string>();
let savedBaselineCursor: string | null = null;

/**
 * Registers an actively hovered interactable and applies the pointer cursor
 * once when transitioning from 0 -> 1 hovered interactables.
 */
export function registerHoverCursor(id: string): void {
  if (activeHoverIds.has(id)) {
    return;
  }
  if (activeHoverIds.size === 0 && typeof document !== "undefined") {
    savedBaselineCursor = document.body.style.cursor;
    document.body.style.cursor = "pointer";
  }
  activeHoverIds.add(id);
}

/**
 * Unregisters a hovered interactable and restores the saved baseline cursor
 * only when no hovered interactables remain (1 -> 0).
 */
export function unregisterHoverCursor(id: string): void {
  if (!activeHoverIds.delete(id)) {
    return;
  }
  if (activeHoverIds.size === 0 && typeof document !== "undefined") {
    document.body.style.cursor = savedBaselineCursor ?? "";
    savedBaselineCursor = null;
  }
}

export function getActiveHoverCount(): number {
  return activeHoverIds.size;
}

/**
 * Reusable R3F interaction wrapper for physical spacecraft consoles, doors,
 * elevator panels, and exterior markers.
 *
 * Updates `spatialRuntime.hoveredInteractableId` imperatively without
 * triggering per-frame React renders; local hover state changes only on
 * discrete pointer enter/leave/cancel/blur/disable events.
 */
export function SpatialInteractable({
  id,
  position = [0, 0, 0],
  rotation = [0, 0, 0],
  disabled = false,
  onActivate,
  onHoverChange,
  children,
}: SpatialInteractableProps) {
  const [hovered, setHovered] = useState(false);
  const isHoveredRef = useRef(false);
  const onHoverChangeRef = useRef(onHoverChange);
  onHoverChangeRef.current = onHoverChange;

  const clearHover = useCallback(
    (notify: boolean) => {
      unregisterHoverCursor(id);
      if (spatialRuntime.hoveredInteractableId === id) {
        setRuntimeHoveredInteractable(null);
      }
      if (isHoveredRef.current) {
        isHoveredRef.current = false;
        setHovered(false);
        if (notify) {
          onHoverChangeRef.current?.(false);
        }
      }
    },
    [id],
  );

  // Clear active hover if the browser window loses focus while hovered.
  useEffect(() => {
    if (!hovered) {
      return;
    }
    const handleWindowBlur = () => {
      clearHover(true);
    };
    window.addEventListener("blur", handleWindowBlur);
    return () => {
      window.removeEventListener("blur", handleWindowBlur);
    };
  }, [hovered, clearHover]);

  // Clear active hover and notify listeners if disabled while hovered.
  useEffect(() => {
    if (!disabled) {
      return;
    }
    clearHover(true);
  }, [disabled, clearHover]);

  // Always unregister active hover tracking on unmount or id change.
  useEffect(() => {
    return () => {
      unregisterHoverCursor(id);
      if (spatialRuntime.hoveredInteractableId === id) {
        setRuntimeHoveredInteractable(null);
      }
      isHoveredRef.current = false;
    };
  }, [id]);

  const handlePointerOver = useCallback(
    (event: ThreeEvent<PointerEvent>) => {
      if (disabled) return;
      event.stopPropagation();
      registerHoverCursor(id);
      setRuntimeHoveredInteractable(id);
      if (!isHoveredRef.current) {
        isHoveredRef.current = true;
        setHovered(true);
        onHoverChangeRef.current?.(true);
      }
    },
    [disabled, id],
  );

  const handlePointerOut = useCallback(
    (event: ThreeEvent<PointerEvent>) => {
      if (disabled) return;
      event.stopPropagation();
      clearHover(true);
    },
    [disabled, clearHover],
  );

  const handlePointerCancel = useCallback(
    (event: ThreeEvent<PointerEvent>) => {
      if (disabled) return;
      event.stopPropagation();
      clearHover(true);
    },
    [disabled, clearHover],
  );

  const handleClick = useCallback(
    (event: ThreeEvent<MouseEvent>) => {
      if (disabled) return;
      event.stopPropagation();
      onActivate?.();
    },
    [disabled, onActivate],
  );

  const content =
    typeof children === "function"
      ? children({ hovered: hovered && !disabled, disabled })
      : children;

  return (
    <group
      name={id}
      position={[position[0], position[1], position[2]]}
      rotation={[rotation[0], rotation[1], rotation[2]]}
      onPointerOver={handlePointerOver}
      onPointerOut={handlePointerOut}
      onPointerCancel={handlePointerCancel}
      onClick={handleClick}
    >
      {content}
    </group>
  );
}
