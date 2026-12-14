"use client";

import { Canvas, useFrame } from "@react-three/fiber";
import { ContactShadows, RoundedBox } from "@react-three/drei";
import { useMemo, useRef } from "react";
import * as THREE from "three";

const HEIGHTS = [0.9, 1.55, 2.2, 3.0];
const XS = [-2.1, -0.7, 0.7, 2.1];

function Column({ i, theme, activeRef }: { i: number; theme: "light" | "dark"; activeRef: React.RefObject<number> }) {
  const ref = useRef<THREE.Group>(null);
  const mat = useRef<THREE.MeshPhysicalMaterial>(null);
  const h = HEIGHTS[i];
  const last = i === 3;
  const base = useMemo(
    () => new THREE.Color(last ? "#ff7a00" : theme === "dark" ? "#5b80ff" : "#4a74ff"),
    [last, theme],
  );
  const lit = useMemo(() => new THREE.Color(last ? "#ffa64d" : "#7d9bff"), [last]);
  useFrame(({ clock }, dt) => {
    const t = clock.elapsedTime;
    const g = ref.current;
    if (!g) return;
    // Grow in, staggered, then breathe slightly.
    const grow = THREE.MathUtils.clamp((t - 0.25 - i * 0.22) / 0.9, 0, 1);
    const e = 1 - Math.pow(1 - grow, 3);
    const breathe = 1 + Math.sin(t * 1.3 + i) * 0.025 * e;
    g.scale.y = Math.max(0.02, e * breathe);
    if (mat.current) {
      const on = activeRef.current === i ? 1 : 0;
      mat.current.color.lerp(on ? lit : base, Math.min(1, dt * 4));
      mat.current.emissiveIntensity = THREE.MathUtils.lerp(mat.current.emissiveIntensity, on ? 0.35 : last ? 0.18 : 0.04, Math.min(1, dt * 4));
    }
  });
  return (
    <group position={[XS[i], 0, -XS[i] * 0.55]}>
      <group ref={ref}>
        <RoundedBox args={[1.05, h, 1.05]} radius={0.14} smoothness={4} position={[0, h / 2, 0]}>
          <meshPhysicalMaterial
            ref={mat}
            color={base}
            emissive={last ? "#ff5a00" : "#1c43c2"}
            emissiveIntensity={last ? 0.18 : 0.04}
            roughness={0.32}
            metalness={0.05}
            clearcoat={1}
            clearcoatRoughness={0.25}
          />
        </RoundedBox>
      </group>
    </group>
  );
}

/** A glowing orange path that climbs across the column tops, with sparks travelling along it. */
function GrowthPath() {
  const curve = useMemo(() => {
    const pts = XS.map((x, i) => new THREE.Vector3(x, HEIGHTS[i] + 0.45, -x * 0.55));
    pts.unshift(new THREE.Vector3(-3.4, 0.35, 3.4 * 0.55));
    pts.push(new THREE.Vector3(3.1, 4.3, -3.1 * 0.55));
    return new THREE.CatmullRomCurve3(pts, false, "catmullrom", 0.4);
  }, []);
  const tube = useMemo(() => new THREE.TubeGeometry(curve, 160, 0.035, 8, false), [curve]);
  const draw = useRef<THREE.Mesh>(null);
  const sparks = useRef<THREE.Group>(null);
  const tmp = useMemo(() => new THREE.Vector3(), []);
  useFrame(({ clock }) => {
    const t = clock.elapsedTime;
    const reveal = THREE.MathUtils.clamp((t - 1.2) / 1.4, 0, 1);
    const geo = draw.current?.geometry as THREE.BufferGeometry | undefined;
    if (geo) geo.setDrawRange(0, Math.floor((geo.index?.count ?? 0) * reveal));
    sparks.current?.children.forEach((c, k) => {
      const u = (t * 0.16 + k / 5) % 1;
      curve.getPointAt(Math.min(u, reveal), tmp);
      c.position.copy(tmp);
      c.scale.setScalar(reveal < 1 ? 0.001 : 0.6 + Math.sin(u * Math.PI) * 0.6);
    });
  });
  return (
    <>
      <mesh ref={draw} geometry={tube}>
        <meshBasicMaterial color="#ff8a1f" toneMapped={false} />
      </mesh>
      <group ref={sparks}>
        {Array.from({ length: 5 }, (_, k) => (
          <mesh key={k}>
            <sphereGeometry args={[0.09, 16, 16]} />
            <meshBasicMaterial color="#ffd2a3" toneMapped={false} />
          </mesh>
        ))}
      </group>
      {/* Arrow head at the end of the path */}
      <mesh position={[3.1, 4.3, -3.1 * 0.55]} rotation={[0, 0, -0.55]}>
        <coneGeometry args={[0.16, 0.38, 20]} />
        <meshBasicMaterial color="#ff8a1f" toneMapped={false} />
      </mesh>
    </>
  );
}

function Rig({ activeRef, children }: { activeRef: React.RefObject<number>; children: React.ReactNode }) {
  const g = useRef<THREE.Group>(null);
  useFrame(({ clock, pointer }, dt) => {
    const t = clock.elapsedTime;
    if (!g.current) return;
    const ty = Math.sin(t * 0.25) * 0.18 + pointer.x * 0.25;
    const tx = -pointer.y * 0.08;
    g.current.rotation.y = THREE.MathUtils.lerp(g.current.rotation.y, ty, Math.min(1, dt * 2.5));
    g.current.rotation.x = THREE.MathUtils.lerp(g.current.rotation.x, tx, Math.min(1, dt * 2.5));
    // Cycle the highlighted service when nobody is hovering.
    activeRef.current = Math.floor(t / 2.2) % 4;
  });
  return <group ref={g}>{children}</group>;
}

export default function StairsScene({ theme, lowPower }: { theme: "light" | "dark"; lowPower: boolean }) {
  const activeRef = useRef(0);
  return (
    <Canvas
      dpr={lowPower ? [1, 1.4] : [1, 1.75]}
      camera={{ position: [6.2, 5.2, 8.4], fov: 34 }}
      gl={{ antialias: !lowPower, alpha: true, powerPreference: lowPower ? "low-power" : "high-performance" }}
      onCreated={({ camera, gl }) => {
        camera.lookAt(0, 1.55, 0);
        gl.toneMapping = THREE.ACESFilmicToneMapping;
      }}
    >
      <ambientLight intensity={theme === "dark" ? 0.7 : 1.1} />
      <hemisphereLight args={["#ffffff", "#c9d6ff", 0.6]} />
      <directionalLight position={[4, 8, 5]} intensity={2.2} />
      <directionalLight position={[-6, 3, -2]} intensity={0.8} color="#ffb070" />
      <Rig activeRef={activeRef}>
        {HEIGHTS.map((_, i) => (
          <Column key={i} i={i} theme={theme} activeRef={activeRef} />
        ))}
        <GrowthPath />
        {!lowPower && (
          <ContactShadows position={[0, 0.001, 0]} scale={12} blur={2.4} opacity={theme === "dark" ? 0.6 : 0.35} far={4} resolution={256} frames={60} />
        )}
      </Rig>
    </Canvas>
  );
}
