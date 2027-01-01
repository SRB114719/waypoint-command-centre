import { MeshPhysicalMaterial, MeshStandardMaterial } from "three";

export interface VesselMaterialSet {
  /** Matte industrial graphite structural bulkheads and wall panels. */
  readonly graphiteHull: MeshStandardMaterial;
  /** Dark anodized graphite deck floor plating. */
  readonly graphiteDeckPlate: MeshStandardMaterial;
  /** Deep matte slate finish for architectural recesses, ceiling coffers, and shadow gaps. */
  readonly recessedSlate: MeshStandardMaterial;
  /** Brushed titanium trim, framing beams, and console housings. */
  readonly brushedTitanium: MeshStandardMaterial;
  /** Darker machined titanium for structural ribs and door housings. */
  readonly darkTitanium: MeshStandardMaterial;
  /** Reinforced low-reflection architectural glass for viewports and partitions. */
  readonly reinforcedGlass: MeshPhysicalMaterial;
  /** Restrained icy-blue functional instrumentation accent (idle state). */
  readonly icyBlueSignal: MeshStandardMaterial;
  /** Elevated icy-blue instrumentation accent for hovered/active interactables. */
  readonly icyBlueActive: MeshStandardMaterial;
  /** Crisp white architectural lighting strip material. */
  readonly whiteTaskLight: MeshStandardMaterial;
}

let cachedMaterials: VesselMaterialSet | null = null;

function createVesselMaterials(): VesselMaterialSet {
  return Object.freeze({
    graphiteHull: new MeshStandardMaterial({
      color: "#252c37",
      roughness: 0.72,
      metalness: 0.24,
    }),
    graphiteDeckPlate: new MeshStandardMaterial({
      color: "#191e27",
      roughness: 0.64,
      metalness: 0.34,
    }),
    recessedSlate: new MeshStandardMaterial({
      color: "#10141c",
      roughness: 0.86,
      metalness: 0.14,
    }),
    brushedTitanium: new MeshStandardMaterial({
      color: "#9aa6b5",
      roughness: 0.32,
      metalness: 0.8,
    }),
    darkTitanium: new MeshStandardMaterial({
      color: "#525d6e",
      roughness: 0.42,
      metalness: 0.72,
    }),
    reinforcedGlass: new MeshPhysicalMaterial({
      color: "#1a2634",
      transparent: true,
      opacity: 0.11,
      roughness: 0.06,
      metalness: 0.06,
      clearcoat: 1.0,
      clearcoatRoughness: 0.05,
      reflectivity: 0.9,
      depthWrite: false,
    }),
    icyBlueSignal: new MeshStandardMaterial({
      color: "#8cd0ee",
      emissive: "#69bee4",
      emissiveIntensity: 0.5,
      roughness: 0.3,
      metalness: 0.18,
    }),
    icyBlueActive: new MeshStandardMaterial({
      color: "#bfe8fa",
      emissive: "#8ed6f5",
      emissiveIntensity: 0.95,
      roughness: 0.24,
      metalness: 0.15,
    }),
    whiteTaskLight: new MeshStandardMaterial({
      color: "#f2f6fb",
      emissive: "#e8f0f8",
      emissiveIntensity: 0.85,
      roughness: 0.22,
      metalness: 0.05,
    }),
  });
}

/**
 * Returns the shared, cached Three.js material set for spacecraft architecture.
 *
 * Lifecycle contract:
 * - Individual rooms MUST NOT call `.dispose()` on these materials when unmounting;
 *   they are shared across all rooms to avoid redundant shader compilation and GPU churn.
 * - Do NOT trigger automatic disposal from React 18 `<StrictMode>`-sensitive effects.
 */
export function getVesselMaterials(): VesselMaterialSet {
  if (!cachedMaterials) {
    cachedMaterials = createVesselMaterials();
  }
  return cachedMaterials;
}

/**
 * Coordinated teardown for the shared spacecraft material cache.
 *
 * Lifecycle contract:
 * - Call ONLY during permanent root-level WebGL Canvas teardown, AFTER the Canvas
 *   and all room meshes are no longer mounted or referencing these materials.
 * - NEVER call on individual room unmounts.
 * - NEVER call merely because a recoverable `webglcontextlost` event occurs
 *   (Three.js restores GPU state on `webglcontextrestored` while meshes remain mounted).
 * - Calling `getVesselMaterials()` after permanent disposal safely allocates a fresh cache.
 */
export function disposeVesselMaterials(): void {
  if (!cachedMaterials) {
    return;
  }

  const materialsToDispose = Object.values(cachedMaterials);
  cachedMaterials = null;

  for (const material of materialsToDispose) {
    material.dispose();
  }
}
