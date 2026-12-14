"use client";

import { useFrame } from "@react-three/fiber";
import { useLayoutEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { ORANGE, ServiceModule, Spark, Stage, Tilt, palette, useHighlight, type SceneProps } from "./kit";

/** "Growth DNA": a rising double helix that turns from blue to orange, with the four services along it. */
const H = 4.6;
const RAD = 0.95;
const TURNS = 1.6;
const STEPS = 30;
const MODS: { y: number; side: 1 | -1 }[] = [
  { y: -1.65, side: -1 },
  { y: -0.55, side: 1 },
  { y: 0.55, side: -1 },
  { y: 1.65, side: 1 },
];

function Helix({ theme, lowPower, reduced }: { theme: SceneProps["theme"]; lowPower: boolean; reduced: boolean }) {
  const c = palette[theme];
  const beads = useRef<THREE.InstancedMesh>(null);
  const rungs = useRef<THREE.InstancedMesh>(null);
  const spin = useRef<THREE.Group>(null);
  const sparks = useRef<THREE.Group>(null);
  const data = useMemo(() => {
    const pts: { a: THREE.Vector3; b: THREE.Vector3; u: number }[] = [];
    for (let i = 0; i < STEPS; i++) {
      const u = i / (STEPS - 1);
      const ang = u * TURNS * Math.PI * 2;
      const y = (u - 0.5) * H;
      pts.push({ a: new THREE.Vector3(Math.cos(ang) * RAD, y, Math.sin(ang) * RAD), b: new THREE.Vector3(-Math.cos(ang) * RAD, y, -Math.sin(ang) * RAD), u });
    }
    return pts;
  }, []);
  useLayoutEffect(() => {
    const m = new THREE.Matrix4();
    const col = new THREE.Color();
    const blue = new THREE.Color(c.main);
    const or = new THREE.Color(ORANGE);
    const pale = new THREE.Color("#dfe7ff");
    const up = new THREE.Vector3(0, 1, 0);
    const q = new THREE.Quaternion();
    data.forEach((d, i) => {
      if (d.u < 0.55) col.copy(blue).lerp(pale, d.u / 0.55);
      else col.copy(pale).lerp(or, (d.u - 0.55) / 0.45);
      m.makeTranslation(d.a.x, d.a.y, d.a.z);
      beads.current?.setMatrixAt(i * 2, m);
      beads.current?.setColorAt(i * 2, col);
      m.makeTranslation(d.b.x, d.b.y, d.b.z);
      beads.current?.setMatrixAt(i * 2 + 1, m);
      beads.current?.setColorAt(i * 2 + 1, col);
      const dir = d.b.clone().sub(d.a);
      q.setFromUnitVectors(up, dir.clone().normalize());
      m.compose(d.a.clone().add(d.b).multiplyScalar(0.5), q, new THREE.Vector3(1, dir.length(), 1));
      rungs.current?.setMatrixAt(i, m);
      rungs.current?.setColorAt(i, col);
    });
    [beads.current, rungs.current].forEach((x) => {
      if (!x) return;
      x.instanceMatrix.needsUpdate = true;
      if (x.instanceColor) x.instanceColor.needsUpdate = true;
    });
  }, [data, c.main]);
  const curveA = useMemo(() => new THREE.CatmullRomCurve3(data.map((d) => d.a)), [data]);
  const curveB = useMemo(() => new THREE.CatmullRomCurve3(data.map((d) => d.b)), [data]);
  const tubeA = useMemo(() => new THREE.TubeGeometry(curveA, 200, 0.03, 8), [curveA]);
  const tubeB = useMemo(() => new THREE.TubeGeometry(curveB, 200, 0.03, 8), [curveB]);
  useFrame(({ clock }, dt) => {
    if (reduced) return;
    if (spin.current) spin.current.rotation.y += dt * 0.45;
    sparks.current?.children.forEach((s, k) => {
      const u = (clock.elapsedTime * 0.14 + k / 6) % 1;
      (k % 2 ? curveB : curveA).getPointAt(u, s.position);
      s.scale.setScalar(Math.sin(u * Math.PI) * 1.4 + 0.001);
    });
  });
  return (
    <group ref={spin}>
      <mesh geometry={tubeA}>
        <meshPhysicalMaterial color={c.soft} metalness={0.8} roughness={0.2} clearcoat={1} />
      </mesh>
      <mesh geometry={tubeB}>
        <meshPhysicalMaterial color={c.soft} metalness={0.8} roughness={0.2} clearcoat={1} />
      </mesh>
      <instancedMesh ref={beads} args={[undefined, undefined, STEPS * 2]}>
        <sphereGeometry args={[0.1, lowPower ? 12 : 20, lowPower ? 12 : 20]} />
        <meshPhysicalMaterial metalness={0.6} roughness={0.22} clearcoat={1} envMapIntensity={1.2} />
      </instancedMesh>
      <instancedMesh ref={rungs} args={[undefined, undefined, STEPS]}>
        <cylinderGeometry args={[0.018, 0.018, 1, 6]} />
        <meshPhysicalMaterial metalness={0.5} roughness={0.3} transparent opacity={0.7} />
      </instancedMesh>
      <group ref={sparks}>
        {Array.from({ length: 6 }, (_, k) => (
          <Spark key={k} r={0.06} />
        ))}
      </group>
    </group>
  );
}

function Scene({ theme, lowPower, reducedMotion }: SceneProps) {
  const hl = useHighlight();
  const refs = useRef<THREE.Group[]>([]);
  useFrame(({ clock }) => {
    if (reducedMotion) return;
    refs.current.forEach((g, i) => g && (g.position.y = MODS[i].y + Math.sin(clock.elapsedTime * 0.9 + i * 1.7) * 0.08));
  });
  return (
    <Tilt reduced={reducedMotion} x={0.12} y={0.3}>
      <group rotation={[0, 0, -0.32]}>
        <Helix theme={theme} lowPower={lowPower} reduced={reducedMotion} />
        {MODS.map((m, i) => (
          <group key={i} position={[m.side * 2.05, m.y, 0.3]} ref={(g) => void (g && (refs.current[i] = g))}>
            <group rotation={[0, 0, 0.32]}>
              <ServiceModule index={i} theme={theme} lowPower={lowPower} hl={hl} scale={0.8} labelOffset={[0, -0.66, 0]} />
            </group>
          </group>
        ))}
      </group>
    </Tilt>
  );
}

export default function HelixScene(p: SceneProps) {
  return (
    <Stage {...p} camera={{ position: [0, 0, 7.8], fov: 42 }}>
      <Scene {...p} />
    </Stage>
  );
}
