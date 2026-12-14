"use client";

import { useFrame } from "@react-three/fiber";
import { useLayoutEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { ORANGE, ORANGE_SOFT, ServiceModule, Stage, Tilt, palette, useHighlight, type SceneProps } from "./kit";

/** "Connected intelligence": a globe of linked data points; signals race across it into the four services. */
const R = 1.9;
const HUB_DIRS = [
  new THREE.Vector3(-0.62, 0.58, 0.55),
  new THREE.Vector3(0.66, 0.52, 0.55),
  new THREE.Vector3(0.62, -0.58, 0.55),
  new THREE.Vector3(-0.66, -0.52, 0.55),
].map((v) => v.normalize());

function fibonacci(n: number) {
  const pts: THREE.Vector3[] = [];
  const g = Math.PI * (3 - Math.sqrt(5));
  for (let i = 0; i < n; i++) {
    const y = 1 - (i / (n - 1)) * 2;
    const r = Math.sqrt(1 - y * y);
    pts.push(new THREE.Vector3(Math.cos(g * i) * r, y, Math.sin(g * i) * r));
  }
  return pts;
}

function Globe({ theme, lowPower, reduced, hl }: { theme: SceneProps["theme"]; lowPower: boolean; reduced: boolean; hl: ReturnType<typeof useHighlight> }) {
  const c = palette[theme];
  const N = lowPower ? 90 : 160;
  const dirs = useMemo(() => fibonacci(N), [N]);
  const edges = useMemo(() => {
    const pos: number[] = [];
    dirs.forEach((a, i) => {
      const near = dirs
        .map((b, j) => ({ j, d: a.distanceToSquared(b) }))
        .filter((o) => o.j > i)
        .sort((x, y) => x.d - y.d)
        .slice(0, 3);
      near.forEach(({ j }) => {
        pos.push(a.x * R, a.y * R, a.z * R, dirs[j].x * R, dirs[j].y * R, dirs[j].z * R);
      });
    });
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    return geo;
  }, [dirs]);
  const nodes = useRef<THREE.InstancedMesh>(null);
  useLayoutEffect(() => {
    const m = new THREE.Matrix4();
    dirs.forEach((d, i) => {
      const s = 0.6 + ((i * 7919) % 10) / 12;
      m.makeScale(s, s, s).setPosition(d.x * R, d.y * R, d.z * R);
      nodes.current?.setMatrixAt(i, m);
    });
    if (nodes.current) nodes.current.instanceMatrix.needsUpdate = true;
  }, [dirs]);

  // Signals: each travels along the sphere surface from a random point into a hub.
  const P = lowPower ? 8 : 16;
  const pulses = useRef<THREE.Mesh[]>([]);
  const trips = useMemo(
    () => Array.from({ length: P }, (_, k) => ({ from: dirs[(k * 37) % dirs.length].clone(), hub: k % 4, phase: k / P })),
    [P, dirs],
  );
  const q = useMemo(() => new THREE.Quaternion(), []);
  const qa = useMemo(() => new THREE.Quaternion(), []);
  const spin = useRef<THREE.Group>(null);
  useFrame(({ clock }) => {
    const t = clock.elapsedTime;
    if (spin.current && !reduced) spin.current.rotation.y = Math.sin(t * 0.18) * 0.38;
    trips.forEach((tr, k) => {
      const m = pulses.current[k];
      if (!m) return;
      const on = hl.active.current === tr.hub;
      const u = reduced ? 0.6 : (t * (on ? 0.5 : 0.28) + tr.phase) % 1;
      if (u < 0.02) tr.from.copy(dirs[Math.floor(Math.random() * dirs.length)]);
      qa.setFromUnitVectors(tr.from, HUB_DIRS[tr.hub]);
      q.identity().slerp(qa, u);
      m.position.copy(tr.from).applyQuaternion(q).multiplyScalar(R * (1 + Math.sin(u * Math.PI) * 0.12));
      m.scale.setScalar(Math.sin(u * Math.PI) * (on ? 1.5 : 1) + 0.001);
      (m.material as THREE.MeshBasicMaterial).color.set(on ? ORANGE_SOFT : c.soft);
    });
  });

  return (
    <group ref={spin}>
      <mesh>
        <sphereGeometry args={[R * 0.97, 48, 48]} />
        <meshPhysicalMaterial color={c.glass} transparent opacity={theme === "dark" ? 0.12 : 0.22} roughness={0.2} metalness={0.3} envMapIntensity={1.2} depthWrite={false} />
      </mesh>
      <lineSegments geometry={edges}>
        <lineBasicMaterial color={c.lattice} transparent opacity={theme === "dark" ? 0.5 : 0.6} />
      </lineSegments>
      <instancedMesh ref={nodes} args={[undefined, undefined, N]}>
        <sphereGeometry args={[0.035, 8, 8]} />
        <meshBasicMaterial color={c.line} toneMapped={false} />
      </instancedMesh>
      {trips.map((_, k) => (
        <mesh key={k} ref={(m) => void (m && (pulses.current[k] = m))}>
          <sphereGeometry args={[0.06, 12, 12]} />
          <meshBasicMaterial color={ORANGE_SOFT} toneMapped={false} />
        </mesh>
      ))}
      {HUB_DIRS.map((d, i) => (
        <group key={i} position={d.clone().multiplyScalar(R * 1.12)}>
          <ServiceModule index={i} theme={theme} lowPower={lowPower} hl={hl} scale={0.78} labelOffset={[0, i < 2 ? 0.7 : -0.7, 0]} />
        </group>
      ))}
      <mesh>
        <icosahedronGeometry args={[0.42, 1]} />
        <meshPhysicalMaterial color={ORANGE} emissive="#ff5a00" emissiveIntensity={0.5} metalness={0.5} roughness={0.25} flatShading />
      </mesh>
    </group>
  );
}

function Scene({ theme, lowPower, reducedMotion }: SceneProps) {
  const hl = useHighlight();
  return (
    <Tilt reduced={reducedMotion} x={0.15} y={0.25}>
      <Globe theme={theme} lowPower={lowPower} reduced={reducedMotion} hl={hl} />
    </Tilt>
  );
}

export default function NetworkScene(p: SceneProps) {
  return (
    <Stage {...p} camera={{ position: [0, 0, 7.4], fov: 42 }}>
      <Scene {...p} />
    </Stage>
  );
}
