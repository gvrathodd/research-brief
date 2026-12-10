import React, { useEffect, useRef } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import { Environment, Float, Lightformer } from "@react-three/drei";
import * as THREE from "three";

export type CoreMode = "idle" | "researching" | "brief";

interface CoreProps {
  mode: CoreMode;
  pointerRef: React.MutableRefObject<{ x: number; y: number }>;
}

function SculpturalCore({ mode, pointerRef }: CoreProps) {
  const groupRef = useRef<THREE.Group>(null);
  const innerRef = useRef<THREE.Mesh>(null);
  const shellRef = useRef<THREE.Mesh>(null);
  const ringARef = useRef<THREE.Mesh>(null);
  const ringBRef = useRef<THREE.Mesh>(null);

  useFrame((state, delta) => {
    const t = state.clock.elapsedTime;
    const isResearching = mode === "researching";
    const isBrief = mode === "brief";
    const isPortrait = state.size.width < 768;

    const targetCamZ = (isResearching ? 5.1 : isBrief ? 6.55 : 6.0) + (isPortrait ? 1.15 : 0);
    const targetCamX = pointerRef.current.x * 0.38 + (isBrief && !isPortrait ? -0.35 : 0);
    const targetCamY = pointerRef.current.y * 0.24;

    state.camera.position.x = THREE.MathUtils.lerp(state.camera.position.x, targetCamX, 0.05);
    state.camera.position.y = THREE.MathUtils.lerp(state.camera.position.y, targetCamY, 0.05);
    state.camera.position.z = THREE.MathUtils.lerp(state.camera.position.z, targetCamZ, 0.05);
    state.camera.lookAt(isBrief && !isPortrait ? 0.5 : 0, 0, 0);

    if (groupRef.current) {
      const targetX = isPortrait ? 0 : isBrief ? 2.45 : 0;
      const targetY = isBrief ? 0.5 : 0;
      const targetZ = isBrief ? -1.45 : 0;
      const baseScale = isPortrait ? 0.72 : 1.0;
      const targetScale = baseScale * (isBrief ? 0.68 : isResearching ? 1.06 : 1.0);

      groupRef.current.position.x = THREE.MathUtils.lerp(groupRef.current.position.x, targetX, 0.045);
      groupRef.current.position.y = THREE.MathUtils.lerp(groupRef.current.position.y, targetY, 0.045);
      groupRef.current.position.z = THREE.MathUtils.lerp(groupRef.current.position.z, targetZ, 0.045);
      groupRef.current.scale.setScalar(THREE.MathUtils.lerp(groupRef.current.scale.x, targetScale, 0.05));

      groupRef.current.rotation.x = THREE.MathUtils.lerp(
        groupRef.current.rotation.x,
        pointerRef.current.y * 0.28,
        0.05
      );
      groupRef.current.rotation.y = THREE.MathUtils.lerp(
        groupRef.current.rotation.y,
        pointerRef.current.x * 0.36 + t * (isResearching ? 0.45 : 0.12),
        0.05
      );
    }

    if (innerRef.current) {
      const pulse = isResearching ? 1 + Math.sin(t * 6) * 0.08 : 1 + Math.sin(t * 1.6) * 0.03;
      innerRef.current.scale.setScalar(pulse);
      innerRef.current.rotation.y -= delta * (isResearching ? 1.4 : 0.35);
      const mat = innerRef.current.material as THREE.MeshPhysicalMaterial;
      mat.emissiveIntensity = THREE.MathUtils.lerp(
        mat.emissiveIntensity,
        isResearching ? 1.85 : isBrief ? 0.45 : 0.9,
        0.08
      );
    }

    if (shellRef.current) {
      shellRef.current.rotation.z += delta * (isResearching ? 0.55 : 0.11);
      const sMat = shellRef.current.material as THREE.MeshPhysicalMaterial;
      sMat.opacity = THREE.MathUtils.lerp(sMat.opacity, isBrief ? 0.32 : 0.95, 0.05);
    }

    if (ringARef.current) {
      ringARef.current.rotation.z += delta * (isResearching ? 1.3 : 0.28);
    }
    if (ringBRef.current) {
      ringBRef.current.rotation.x -= delta * (isResearching ? 1.1 : 0.22);
    }
  });

  return (
    <Float speed={mode === "researching" ? 2.4 : 1.15} rotationIntensity={0.22} floatIntensity={0.42}>
      <group ref={groupRef}>
        {/* Inner brushed copper/amber liquid-chrome core */}
        <mesh ref={innerRef}>
          <torusKnotGeometry args={[0.52, 0.19, 128, 28]} />
          <meshPhysicalMaterial
            color="#c26334"
            emissive="#FF5500"
            emissiveIntensity={0.9}
            metalness={0.95}
            roughness={0.16}
            clearcoat={1}
            clearcoatRoughness={0.1}
            iridescence={0.4}
          />
        </mesh>

        {/* Outer faceted smoked-glass polyhedron */}
        <mesh ref={shellRef}>
          <icosahedronGeometry args={[1.48, 0]} />
          <meshPhysicalMaterial
            color="#151923"
            transmission={0.9}
            transparent
            opacity={0.95}
            roughness={0.09}
            metalness={0.06}
            thickness={1.25}
            ior={1.52}
            iridescence={0.55}
            iridescenceIOR={1.3}
            clearcoat={1}
            clearcoatRoughness={0.08}
          />
        </mesh>

        {/* Orbital brushed-titanium rings */}
        <mesh ref={ringARef} rotation={[Math.PI / 3.2, 0.35, 0]}>
          <torusGeometry args={[1.95, 0.014, 16, 120]} />
          <meshPhysicalMaterial color="#94a3b8" metalness={0.92} roughness={0.22} />
        </mesh>
        <mesh ref={ringBRef} rotation={[-Math.PI / 2.6, -0.45, 0.3]}>
          <torusGeometry args={[2.22, 0.011, 16, 120]} />
          <meshPhysicalMaterial
            color="#FF5500"
            emissive="#FF5500"
            emissiveIntensity={0.4}
            metalness={0.85}
            roughness={0.25}
          />
        </mesh>
      </group>
    </Float>
  );
}

class CanvasErrorBoundary extends React.Component<
  { children: React.ReactNode },
  { hasError: boolean }
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false };
  }
  static getDerivedStateFromError() {
    return { hasError: true };
  }
  render() {
    if (this.state.hasError) return null;
    return this.props.children;
  }
}

export function LiquidCoreCanvas({ mode }: { mode: CoreMode }) {
  const pointerRef = useRef({ x: 0, y: 0 });

  useEffect(() => {
    function update(cx: number, cy: number) {
      pointerRef.current.x = (cx / window.innerWidth) * 2 - 1;
      pointerRef.current.y = -((cy / window.innerHeight) * 2 - 1);
    }
    function onMove(e: MouseEvent) {
      update(e.clientX, e.clientY);
    }
    function onTouch(e: TouchEvent) {
      if (e.touches[0]) update(e.touches[0].clientX, e.touches[0].clientY);
    }
    window.addEventListener("mousemove", onMove, { passive: true });
    window.addEventListener("touchmove", onTouch, { passive: true });
    return () => {
      window.removeEventListener("mousemove", onMove);
      window.removeEventListener("touchmove", onTouch);
    };
  }, []);

  return (
    <div className="no-print pointer-events-none fixed inset-0 z-0" aria-hidden="true">
      <CanvasErrorBoundary>
        <Canvas
          dpr={[1, 2]}
          camera={{ position: [0, 0, 6], fov: 45 }}
          gl={{ antialias: true, alpha: true, powerPreference: "high-performance" }}
        >
          <color attach="background" args={["#070709"]} />
          <fog attach="fog" args={["#070709", 5, 14]} />
          <ambientLight intensity={0.2} />
          <directionalLight position={[-4, 5, 4]} intensity={1.2} color="#e2e8f0" />
          <pointLight position={[3, -2, 3]} intensity={2.2} color="#FF5500" distance={10} />

          <Environment resolution={256}>
            <Lightformer
              form="rect"
              intensity={2.6}
              color="#e0f2fe"
              position={[-4, 4, 3]}
              scale={[6, 2, 1]}
              target={[0, 0, 0]}
            />
            <Lightformer
              form="rect"
              intensity={1.6}
              color="#ffffff"
              position={[0, 6, -2]}
              scale={[8, 1.5, 1]}
              target={[0, 0, 0]}
            />
            <Lightformer
              form="rect"
              intensity={3.4}
              color="#FF5500"
              position={[4.5, -2.5, 2]}
              scale={[4.5, 2, 1]}
              target={[0, 0, 0]}
            />
          </Environment>

          <SculpturalCore mode={mode} pointerRef={pointerRef} />
        </Canvas>
      </CanvasErrorBoundary>
    </div>
  );
}
