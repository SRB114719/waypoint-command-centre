import { Stars } from "@react-three/drei";
import { Canvas, useFrame } from "@react-three/fiber";
import { useEffect, useRef } from "react";
import type { Group } from "three";

interface OrbitalStationSceneProps {
  onContextLost?: () => void;
}

function StationRig() {
  const rigRef = useRef<Group>(null);
  const ringRef = useRef<Group>(null);
  const pointerRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });

  useEffect(() => {
    const handleMove = (event: PointerEvent) => {
      pointerRef.current.x = (event.clientX / window.innerWidth - 0.5) * 0.35;
      pointerRef.current.y = (event.clientY / window.innerHeight - 0.5) * 0.25;
    };
    window.addEventListener("pointermove", handleMove, { passive: true });
    return () => window.removeEventListener("pointermove", handleMove);
  }, []);

  useFrame((state, delta) => {
    const clamped = Math.min(delta, 0.05);
    const t = state.clock.elapsedTime;
    if (ringRef.current) {
      ringRef.current.rotation.z += clamped * 0.06;
    }
    if (rigRef.current) {
      const targetX = -0.36 + pointerRef.current.y * 0.25 + Math.sin(t * 0.12) * 0.03;
      const targetY = -0.45 + pointerRef.current.x * 0.35 + t * 0.025;
      rigRef.current.rotation.x += (targetX - rigRef.current.rotation.x) * clamped * 1.4;
      rigRef.current.rotation.y += (targetY - rigRef.current.rotation.y) * clamped * 1.4;
    }
  });

  return (
    <group ref={rigRef} position={[4.2, 1.35, -3.5]} scale={0.9}>
      <group ref={ringRef}>
        <mesh>
          <torusGeometry args={[2.6, 0.1, 14, 72]} />
          <meshStandardMaterial
            color="#191D38"
            metalness={0.78}
            roughness={0.32}
            emissive="#11172B"
            emissiveIntensity={0.6}
          />
        </mesh>
        <mesh>
          <torusGeometry args={[2.46, 0.022, 8, 72]} />
          <meshBasicMaterial color="#65DDF5" transparent opacity={0.55} />
        </mesh>
        {[0, 1, 2, 3].map((idx) => (
          <mesh key={idx} rotation={[0, 0, (idx * Math.PI) / 2]}>
            <boxGeometry args={[5.0, 0.07, 0.08]} />
            <meshStandardMaterial color="#1E2547" metalness={0.7} roughness={0.4} />
          </mesh>
        ))}
      </group>

      <mesh rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[0.38, 0.38, 3.6, 18]} />
        <meshStandardMaterial
          color="#1E2547"
          metalness={0.82}
          roughness={0.28}
        />
      </mesh>
      <mesh position={[0, 0, 1.82]}>
        <torusGeometry args={[0.42, 0.035, 10, 32]} />
        <meshBasicMaterial color="#B28AFF" transparent opacity={0.65} />
      </mesh>
      <mesh position={[0, 0, -1.82]}>
        <torusGeometry args={[0.32, 0.028, 10, 32]} />
        <meshBasicMaterial color="#65DDF5" transparent opacity={0.5} />
      </mesh>

      <group position={[0, 0, -0.35]}>
        <mesh position={[-3.9, 0, 0]}>
          <boxGeometry args={[2.1, 0.03, 0.72]} />
          <meshStandardMaterial
            color="#11172B"
            metalness={0.65}
            roughness={0.3}
            emissive="#9166F5"
            emissiveIntensity={0.2}
          />
        </mesh>
        <mesh position={[3.9, 0, 0]}>
          <boxGeometry args={[2.1, 0.03, 0.72]} />
          <meshStandardMaterial
            color="#11172B"
            metalness={0.65}
            roughness={0.3}
            emissive="#9166F5"
            emissiveIntensity={0.2}
          />
        </mesh>
      </group>
    </group>
  );
}

export default function OrbitalStationScene({
  onContextLost,
}: OrbitalStationSceneProps) {
  return (
    <Canvas
      dpr={[1, 1.5]}
      camera={{ position: [0, 0.6, 9], fov: 42, near: 0.1, far: 120 }}
      gl={{
        alpha: true,
        antialias: true,
        powerPreference: "low-power",
      }}
      onCreated={({ gl }) => {
        const canvas = gl.domElement;
        const handleLost = (event: Event) => {
          event.preventDefault();
          onContextLost?.();
        };
        canvas.addEventListener("webglcontextlost", handleLost, false);
      }}
      className="h-full w-full"
    >
      <ambientLight intensity={0.25} color="#8992B5" />
      <directionalLight position={[6, 5, 4]} intensity={1.3} color="#65DDF5" />
      <directionalLight position={[-6, -3, -2]} intensity={0.95} color="#9166F5" />
      <pointLight position={[2.2, 2.2, -1]} intensity={1.2} distance={14} color="#B28AFF" />
      <Stars radius={45} depth={30} count={900} factor={2.2} saturation={0.15} fade speed={0.25} />
      <StationRig />
    </Canvas>
  );
}
