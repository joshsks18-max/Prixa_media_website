"use client";

import { useFrame } from "@react-three/fiber";
import { useMemo, useRef } from "react";
import * as THREE from "three";
import { ORANGE, ORANGE_SOFT, ServiceModule, Spark, Stage, Tilt, palette, useHighlight, type SceneProps } from "./kit";

/** "Growth engine": a glowing core held by four gimbal rings, one per service, each carrying its module. */
const RINGS = [
  { r: 1.25, tilt: [Math.PI / 2.3, 0, 0.3], speed: 0.32 },
  { r: 1.7, tilt: [Math.PI / 2, 0.9, 0], speed: -0.24 },
  { r: 2.15, tilt: [0.35, 0, 0.5], speed: 0.19 },
  { r: 2.6, tilt: [Math.PI / 2.8, -0.7, -0.2], speed: -0.15 },
] as const;

function Ring({ i, theme, lowPower, reduced, hl }: { i: number; theme: SceneProps["theme"]; lowPower: boolean; reduced: boolean; hl: ReturnType<typeof useHighlight> }) {
  const c = palette[theme];
  const spin = useRef<THREE.Group>(null);
  const carrier = useRef<THREE.Group>(null);
  const tube = useRef<THREE.MeshPhysicalMaterial>(null);
  const counter = useRef<THREE.Group>(null);
  const { r, tilt, speed } = RINGS[i];
  const angle = useRef(i * 1.7);
  const base = useMemo(() => new THREE.Color(i % 2 ? c.soft : c.main), [i, c]);
  const orange = useMemo(() => new THREE.Color(ORANGE), []);
  useFrame((_, dt) => {
    const on = hl.active.current === i;
    if (!reduced) angle.current += dt * speed * (on ? 0.35 : 1);
    if (spin.current) spin.current.rotation.z = angle.current;
    if (carrier.current) carrier.current.position.set(r, 0, 0);
    // Keep the module upright on screen while its ring turns.
    if (counter.current && spin.current) {
      counter.current.quaternion.copy(spin.current.getWorldQuaternion(new THREE.Quaternion()).invert());
    }
    if (tube.current) {
      tube.current.color.copy(on ? orange : base);
    }
  });
  return (
    <group rotation={tilt as unknown as THREE.Euler}>
      <mesh>
        <torusGeometry args={[r, 0.028, 10, lowPower ? 96 : 192]} />
        <meshPhysicalMaterial ref={tube} color={i % 2 ? c.soft : c.main} metalness={0.8} roughness={0.2} clearcoat={1} envMapIntensity={1.2} />
      </mesh>
      <group ref={spin}>
        <group ref={carrier}>
          <group ref={counter}>
            <ServiceModule index={i} theme={theme} lowPower={lowPower} hl={hl} scale={0.72} labelOffset={[0, -0.62, 0]} />
          </group>
        </group>
        {/* a spark running the other way along the ring */}
        <Spark position={[-r, 0, 0]} r={0.045} />
      </group>
    </group>
  );
}

function Core({ reduced }: { reduced: boolean }) {
  const m = useRef<THREE.Mesh>(null);
  const halo = useRef<THREE.Mesh>(null);
  useFrame(({ clock }, dt) => {
    if (reduced) return;
    if (m.current) {
      m.current.rotation.y += dt * 0.4;
      m.current.rotation.x += dt * 0.15;
    }
    if (halo.current) halo.current.scale.setScalar(1 + Math.sin(clock.elapsedTime * 1.6) * 0.06);
  });
  return (
    <>
      <mesh ref={m}>
        <icosahedronGeometry args={[0.6, 2]} />
        <meshPhysicalMaterial color={ORANGE} emissive="#ff5a00" emissiveIntensity={0.6} metalness={0.4} roughness={0.25} clearcoat={1} flatShading />
      </mesh>
      <mesh ref={halo}>
        <sphereGeometry args={[0.95, 32, 32]} />
        <meshBasicMaterial color={ORANGE_SOFT} transparent opacity={0.07} blending={THREE.AdditiveBlending} depthWrite={false} toneMapped={false} />
      </mesh>
    </>
  );
}

function Scene({ theme, lowPower, reducedMotion }: SceneProps) {
  const hl = useHighlight();
  return (
    <Tilt reduced={reducedMotion} x={0.2} y={0.3}>
      <Core reduced={reducedMotion} />
      {RINGS.map((_, i) => (
        <Ring key={i} i={i} theme={theme} lowPower={lowPower} reduced={reducedMotion} hl={hl} />
      ))}
    </Tilt>
  );
}

export default function OrbitScene(p: SceneProps) {
  return (
    <Stage {...p} camera={{ position: [0, 0.4, 7.8], fov: 42 }}>
      <Scene {...p} />
    </Stage>
  );
}
