import { useCallback, useEffect, useMemo, useRef } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { usePreferences } from "../contexts/PreferencesContext";
import { spatialStore } from "./spatialStore";
import type { NavigateRoomOptions, RoomId, TransitionMode } from "./types";
import {
  getPathForRoom,
  isValidRoomId,
  resolveRoomFromPathname,
} from "./vesselGraph";

export interface SpatialNavigateOptions extends NavigateRoomOptions {
  readonly search?: string;
  readonly replace?: boolean;
  readonly planetSlug?: string | null;
}

interface PendingSyncEntry {
  readonly pathname: string;
  readonly roomId: RoomId;
}

let pendingSync: PendingSyncEntry | null = null;

function normalizePathname(pathname: string): string {
  if (!pathname) return "/";
  const trimmed = pathname.split("?")[0]?.split("#")[0] ?? "/";
  if (trimmed === "/") return "/";
  return trimmed.endsWith("/") ? trimmed.slice(0, -1) : trimmed;
}

function normalizeSearch(search: string | undefined): string {
  if (!search) return "";
  const trimmed = search.trim();
  if (!trimmed || trimmed === "?") return "";
  return trimmed.startsWith("?") ? trimmed : `?${trimmed}`;
}

export function resetPendingNavigationSync(): void {
  pendingSync = null;
}

export function extractPlanetSlug(pathname: string, search: string): string | null {
  const roomId = resolveRoomFromPathname(pathname);
  if (roomId !== "navigation-chamber") {
    return null;
  }
  const normalized = normalizeSearch(search);
  if (!normalized) {
    return null;
  }
  const raw = new URLSearchParams(normalized).get("planet");
  const trimmed = raw?.trim() ?? "";
  return trimmed.length > 0 ? trimmed : null;
}

export function syncLocationToSpatialStore(params: {
  pathname: string;
  search: string;
  isInitial: boolean;
  effectiveReducedMotion: boolean;
  lastSyncedRoomId: RoomId | null;
}): RoomId {
  const normalizedPath = normalizePathname(params.pathname);
  const targetRoomId = resolveRoomFromPathname(normalizedPath);
  const planetSlug = extractPlanetSlug(normalizedPath, params.search);

  spatialStore.setActivePlanetSlug(planetSlug);

  if (
    pendingSync !== null &&
    pendingSync.pathname === normalizedPath &&
    pendingSync.roomId === targetRoomId
  ) {
    pendingSync = null;
    return targetRoomId;
  }

  pendingSync = null;

  if (params.isInitial) {
    spatialStore.navigateToRoom(targetRoomId, { mode: "instant" });
    return targetRoomId;
  }

  if (
    targetRoomId === params.lastSyncedRoomId &&
    targetRoomId === spatialStore.getSnapshot().activeRoomId
  ) {
    // Query-parameter-only update inside the same room (e.g. ?planet=a -> ?planet=b).
    return targetRoomId;
  }

  const mode: TransitionMode = params.effectiveReducedMotion
    ? "instant"
    : "cinematic";
  spatialStore.navigateToRoom(targetRoomId, { mode });
  return targetRoomId;
}

export function dispatchSpatialNavigation(params: {
  roomId: RoomId;
  options?: SpatialNavigateOptions;
  effectiveReducedMotion: boolean;
  currentPathname: string;
  currentSearch?: string;
  navigate: (to: string, opts?: { replace?: boolean }) => void;
}): void {
  const { roomId, options, effectiveReducedMotion, currentPathname, navigate } =
    params;

  if (!isValidRoomId(roomId)) {
    return;
  }

  const basePath = getPathForRoom(roomId);
  let searchStr = normalizeSearch(options?.search);

  if (roomId === "navigation-chamber" && options?.planetSlug !== undefined) {
    const trimmedSlug = options.planetSlug?.trim() ?? "";
    searchStr = trimmedSlug
      ? `?planet=${encodeURIComponent(trimmedSlug)}`
      : "";
  }

  const fullUrl = searchStr ? `${basePath}${searchStr}` : basePath;
  const effectiveMode: TransitionMode = effectiveReducedMotion
    ? "instant"
    : (options?.mode ?? "cinematic");

  const nextPlanetSlug =
    roomId === "navigation-chamber"
      ? options?.planetSlug !== undefined
        ? options.planetSlug?.trim() || null
        : extractPlanetSlug(basePath, searchStr)
      : null;

  spatialStore.setActivePlanetSlug(nextPlanetSlug);

  const normalizedCurrentPath = normalizePathname(currentPathname);
  const normalizedCurrentSearch = normalizeSearch(params.currentSearch);
  const urlChanged =
    normalizedCurrentPath !== basePath || normalizedCurrentSearch !== searchStr;

  const isSameRoom = roomId === spatialStore.getSnapshot().activeRoomId;
  const shouldTriggerRoomNav = !isSameRoom || options?.openConsole !== undefined;

  if (shouldTriggerRoomNav) {
    spatialStore.navigateToRoom(roomId, {
      mode: effectiveMode,
      openConsole: options?.openConsole,
      edgeKind: options?.edgeKind,
    });
    if (normalizedCurrentPath !== basePath) {
      pendingSync = { pathname: basePath, roomId };
    }
  }

  if (urlChanged) {
    navigate(fullUrl, { replace: options?.replace });
  }
}

export function useSpatialRouteSync(): void {
  const location = useLocation();
  const { effectiveReducedMotion } = usePreferences();

  const hasInitializedRef = useRef(false);
  const lastSyncedRoomRef = useRef<RoomId | null>(null);
  const reducedMotionRef = useRef(effectiveReducedMotion);

  reducedMotionRef.current = effectiveReducedMotion;

  useEffect(() => {
    const resolvedRoomId = syncLocationToSpatialStore({
      pathname: location.pathname,
      search: location.search,
      isInitial: !hasInitializedRef.current,
      effectiveReducedMotion: reducedMotionRef.current,
      lastSyncedRoomId: lastSyncedRoomRef.current,
    });
    hasInitializedRef.current = true;
    lastSyncedRoomRef.current = resolvedRoomId;
  }, [location.pathname, location.search]);

  useEffect(() => {
    if (
      effectiveReducedMotion &&
      spatialStore.getSnapshot().transitionStatus === "transitioning"
    ) {
      spatialStore.completeTransition();
    }
  }, [effectiveReducedMotion]);
}

export interface SpatialNavigationApi {
  readonly navigateToRoom: (
    roomId: RoomId,
    options?: SpatialNavigateOptions,
  ) => void;
  readonly navigateToPlanet: (
    slug: string,
    options?: Omit<SpatialNavigateOptions, "planetSlug" | "search">,
  ) => void;
}

/**
 * Single reusable spatial navigation hook for UI controls, CommandPalette,
 * and future 3D interactables. Keeps URL and `spatialStore` synchronized
 * without feedback loops and respects reduced-motion preferences.
 */
export function useSpatialNavigation(): SpatialNavigationApi {
  const navigate = useNavigate();
  const location = useLocation();
  const { effectiveReducedMotion } = usePreferences();

  const navigateToRoom = useCallback(
    (roomId: RoomId, options?: SpatialNavigateOptions) => {
      dispatchSpatialNavigation({
        roomId,
        options,
        effectiveReducedMotion,
        currentPathname: location.pathname,
        currentSearch: location.search,
        navigate,
      });
    },
    [navigate, location.pathname, location.search, effectiveReducedMotion],
  );

  const navigateToPlanet = useCallback(
    (
      slug: string,
      options?: Omit<SpatialNavigateOptions, "planetSlug" | "search">,
    ) => {
      dispatchSpatialNavigation({
        roomId: "navigation-chamber",
        options: {
          ...options,
          planetSlug: slug,
        },
        effectiveReducedMotion,
        currentPathname: location.pathname,
        currentSearch: location.search,
        navigate,
      });
    },
    [navigate, location.pathname, location.search, effectiveReducedMotion],
  );

  return useMemo(
    () => ({ navigateToRoom, navigateToPlanet }),
    [navigateToRoom, navigateToPlanet],
  );
}
