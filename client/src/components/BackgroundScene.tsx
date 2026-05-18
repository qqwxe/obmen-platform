import { Canvas, useFrame } from "@react-three/fiber";
import { Float, MeshDistortMaterial, OrbitControls } from "@react-three/drei";
import { useRef } from "react";
import type { Mesh } from "three";

function Orb({ position, color }: { position: [number, number, number]; color: string }) {
  const ref = useRef<Mesh>(null);

  useFrame((_state, delta) => {
    if (ref.current) {
      ref.current.rotation.x += delta * 0.12;
      ref.current.rotation.y += delta * 0.18;
    }
  });

  return (
    <Float speed={1.6} rotationIntensity={1.1} floatIntensity={1.2}>
      <mesh ref={ref} position={position}>
        <icosahedronGeometry args={[1, 8]} />
        <MeshDistortMaterial color={color} distort={0.35} radius={1} roughness={0.1} metalness={0.6} />
      </mesh>
    </Float>
  );
}

export function BackgroundScene() {
  return (
    <div className="background-scene">
      <Canvas camera={{ position: [0, 0, 6], fov: 55 }}>
        <ambientLight intensity={1.2} />
        <directionalLight position={[5, 6, 5]} intensity={2} />
        <Orb position={[-2, 1, -0.5]} color="#f7c948" />
        <Orb position={[2.4, -0.8, -1.2]} color="#ffdd75" />
        <Orb position={[0.2, 2, -1.6]} color="#2b2a25" />
        <OrbitControls enablePan={false} enableZoom={false} autoRotate autoRotateSpeed={0.4} />
      </Canvas>
    </div>
  );
}
