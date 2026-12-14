"use client";

import { useFrame } from "@react-three/fiber";
import { useMemo, useRef } from "react";
import * as THREE from "three";
import { ORANGE, ORANGE_SOFT, ServiceModule, Spark, Stage, Tilt, palette, useHighlight, type SceneProps } from "./kit";

/** "We Decode": one beam of light enters a glass prism and splits into the four services. */
const PRISM = new THREE.Vector3(-0.95, 0, 0);
const MODULES: [number, number, number][] = [
  [1.75, 1.75, 0.2],
  [2.25, 0.6, -0.3],
  [2.25, -0.6, -0.3],
  [1.75, -1.75, 0.2],
];
const SOURCE = new THREE.Vector3(-3.6, -0.55, 0.3);

function Beam({ from, to, color, width, index, hl }: { from: THREE.Vector3; to: THREE.Vector3; color: string; width: number; index: number; hl: ReturnType<typeof useHighlight> | null }) {
  const { pos, quat, len } = useMemo(() => {
    const dir = to.clone().sub(from);
    const len = dir.length();
    const quat = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize());
    return { pos: from.clone().add(to).multiplyScalar(0.5), quat, len };
  }, [from, to]);
  const core = useRef<THREE.Mesh>(null);
  const glow = useRef<THREE.Mesh>(null);
  const sparks = useRef<THREE.Group>(null);
  const tmp = useMemo(() => new THREE.Vector3(), []);
  useFrame(({ clock }, dt) => {
    const on = hl ? hl.active.current === index : true;
    const g = glow.current?.material as THREE.MeshBasicMaterial | undefined;
    if (g) g.opacity = THREE.MathUtils.damp(g.opacity, on ? 0.35 : 0.12, 6, dt);
    const c = core.current?.material as THREE.MeshBasicMaterial | undefined;
    if (c) c.opacity = THREE.MathUtils.damp(c.opacity, on ? 1 : 0.55, 6, dt);
    sparks.current?.children.forEach((m, k) => {
      const u = (clock.elapsedTime * (on ? 0.7 : 0.35) + k / 3 + index * 0.13) % 1;
      tmp.copy(from).lerp(to, u);
      m.position.copy(tmp);
      m.scale.setScalar(Math.sin(u * Math.PI) * (on ? 1.3 : 0.9) + 0.001);
    });
  });
  return (
    <>
      <mesh position={pos} quaternion={quat} ref={core}>
        <cylinderGeometry args={[width, width, len, 8, 1, true]} />
        <meshBasicMaterial color={color} toneMapped={false} transparent opacity={0.8} />
      </mesh>
      <mesh position={pos} quaternion={quat} ref={glow}>
        <cylinderGeometry args={[width * 4, width * 4, len, 12, 1, true]} />
        <meshBasicMaterial color={color} transparent opacity={0.15} depthWrite={false} blending={THREE.AdditiveBlending} toneMapped={false} />
      </mesh>
      <group ref={sparks}>
        {[0, 1, 2].map((k) => (
          <Spark key={k} r={width * 2.4} color="#ffffff" />
        ))}
      </group>
    </>
  );
}

function Prism({ lowPower, reduced }: { lowPower: boolean; reduced: boolean }) {
  const m = useRef<THREE.Group>(null);
  useFrame(({ clock }, dt) => {
    if (!m.current || reduced) return;
    m.current.rotation.y += dt * 0.35;
    m.current.position.y = Math.sin(clock.elapsedTime * 0.8) * 0.06;
  });
  return (
    <group position={PRISM}>
      <group ref={m} rotation={[0.25, 0, 0.12]}>
        <mesh>
          <cylinderGeometry args={[0.95, 0.95, 1.7, 3]} />
          {lowPower ? (
            <meshPhysicalMaterial color="#cfe0ff" roughness={0.05} metalness={0.1} transparent opacity={0.55} clearcoat={1} envMapIntensity={1.6} />
          ) : (
            <meshPhysicalMaterial color="#e6eeff" roughness={0.04} transmission={1} thickness={1.2} ior={1.45} iridescence={0.6} clearcoat={1} envMapIntensity={1.6} />
          )}
        </mesh>
        <mesh>
          <cylinderGeometry args={[0.97, 0.97, 1.72, 3]} />
          <meshBasicMaterial color="#7d9bff" wireframe transparent opacity={0.5} />
        </mesh>
      </group>
      <mesh>
        <sphereGeometry args={[0.32, 24, 24]} />
        <meshBasicMaterial color={ORANGE_SOFT} transparent opacity={0.5} blending={THREE.AdditiveBlending} depthWrite={false} toneMapped={false} />
      </mesh>
    </group>
  );
}

function Scene({ theme, lowPower, reducedMotion }: SceneProps) {
  const hl = useHighlight();
  const c = palette[theme];
  const ends = useMemo(() => MODULES.map((p) => new THREE.Vector3(...p)), []);
  const colors = [c.soft, c.main, c.deep, ORANGE];
  return (
    <Tilt reduced={reducedMotion}>
      <Beam from={SOURCE} to={PRISM} color={ORANGE_SOFT} width={0.03} index={-1} hl={null} />
      <Prism lowPower={lowPower} reduced={reducedMotion} />
      {ends.map((e, i) => (
        <Beam key={i} from={PRISM.clone().add(new THREE.Vector3(0.25, 0, 0))} to={e} color={colors[i]} width={0.022} index={i} hl={hl} />
      ))}
      {ends.map((e, i) => (
        <group key={i} position={e}>
          <ServiceModule index={i} theme={theme} lowPower={lowPower} hl={hl} labelOffset={[0, i < 2 ? 0.72 : -0.72, 0]} scale={0.85} />
        </group>
      ))}
    </Tilt>
  );
}

export default function PrismScene(p: SceneProps) {
  return (
    <Stage {...p} camera={{ position: [0, 0, 7.6], fov: 42 }}>
      <Scene {...p} />
    </Stage>
  );
}
