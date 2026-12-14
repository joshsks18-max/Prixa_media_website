"use client";

import { useFrame } from "@react-three/fiber";
import { useMemo, useRef } from "react";
import * as THREE from "three";
import { RoundedBoxGeometry } from "three-stdlib";
import { ORANGE, ServiceModule, Stage, Tilt, palette, useHighlight, type SceneProps } from "./kit";

/** "Decoded": scattered pieces fly in and lock together into one solid structure, then breathe apart again. */
const GAP = 0.6;
const CYCLE = 9;
const CORNERS: [number, number, number][] = [
  [-2.35, 1.6, 0.2],
  [2.35, 1.6, 0.2],
  [2.35, -1.6, 0.2],
  [-2.35, -1.6, 0.2],
];

const ease = (x: number) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);

function Blocks({ theme, lowPower, reduced }: { theme: SceneProps["theme"]; lowPower: boolean; reduced: boolean }) {
  const c = palette[theme];
  const geo = useMemo(() => new RoundedBoxGeometry(0.54, 0.54, 0.54, lowPower ? 2 : 4, 0.08), [lowPower]);
  const cells = useMemo(() => {
    const out: { home: THREE.Vector3; away: THREE.Vector3; rot: THREE.Euler; delay: number; orange: boolean }[] = [];
    let k = 0;
    for (let x = -1; x <= 1; x++)
      for (let y = -1; y <= 1; y++)
        for (let z = -1; z <= 1; z++) {
          const home = new THREE.Vector3(x * GAP, y * GAP, z * GAP);
          const dir = new THREE.Vector3(Math.sin(k * 12.9898) , Math.cos(k * 78.233), Math.sin(k * 3.7) * 0.6).normalize();
          const away = dir.multiplyScalar(2.1 + ((k * 37) % 10) / 10);
          out.push({ home, away, rot: new THREE.Euler(k * 0.7, k * 1.3, k * 0.4), delay: ((k * 7) % 27) / 27, orange: [4, 13, 22, 26].includes(k) });
          k++;
        }
    return out;
  }, []);
  const inst = useRef<THREE.InstancedMesh>(null);
  const group = useRef<THREE.Group>(null);
  const m = useMemo(() => new THREE.Matrix4(), []);
  const q = useMemo(() => new THREE.Quaternion(), []);
  const qi = useMemo(() => new THREE.Quaternion(), []);
  const p = useMemo(() => new THREE.Vector3(), []);
  const s = useMemo(() => new THREE.Vector3(1, 1, 1), []);
  const colorsSet = useRef(false);
  useFrame(({ clock }, dt) => {
    const mesh = inst.current;
    if (!mesh) return;
    if (!colorsSet.current) {
      const blue = new THREE.Color(c.main);
      const soft = new THREE.Color(c.soft);
      const or = new THREE.Color(ORANGE);
      cells.forEach((cell, i) => mesh.setColorAt(i, cell.orange ? or : i % 5 === 0 ? soft : blue));
      if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
      colorsSet.current = true;
    }
    const t = reduced ? 4 : clock.elapsedTime;
    const ph = t % CYCLE;
    cells.forEach((cell, i) => {
      // 0-0.6 scattered, 0.6-3 assembling (staggered), 3-6.8 solid, 6.8-8.6 drifting apart
      let k: number;
      if (ph < 0.6) k = 0;
      else if (ph < 3) k = ease(THREE.MathUtils.clamp((ph - 0.6 - cell.delay * 1.2) / 1.2, 0, 1));
      else if (ph < 6.8) k = 1;
      else k = 1 - ease(THREE.MathUtils.clamp((ph - 6.8 - cell.delay * 0.6) / 1.2, 0, 1));
      const float = (1 - k) * Math.sin(t * 1.2 + i) * 0.12;
      p.copy(cell.away).lerp(cell.home, k);
      p.y += float;
      // a gentle "breathing" gap while solid
      if (k === 1) p.multiplyScalar(1 + Math.max(0, Math.sin((ph - 3) * 2.2)) * 0.05);
      qi.setFromEuler(cell.rot);
      q.identity().slerp(qi, 1 - k);
      m.compose(p, q, s);
      mesh.setMatrixAt(i, m);
    });
    mesh.instanceMatrix.needsUpdate = true;
    if (group.current && !reduced) {
      group.current.rotation.y += dt * 0.35;
      group.current.rotation.x = 0.45 + Math.sin(t * 0.4) * 0.1;
    }
  });
  return (
    <group ref={group} rotation={[0.45, 0.6, 0]}>
      <instancedMesh ref={inst} args={[geo, undefined, cells.length]}>
        <meshPhysicalMaterial metalness={lowPower ? 0.5 : 0.7} roughness={0.22} clearcoat={lowPower ? 0 : 1} clearcoatRoughness={0.15} envMapIntensity={1.2} />
      </instancedMesh>
    </group>
  );
}

function Corners({ theme, lowPower, reduced, hl }: { theme: SceneProps["theme"]; lowPower: boolean; reduced: boolean; hl: ReturnType<typeof useHighlight> }) {
  const refs = useRef<THREE.Group[]>([]);
  useFrame(({ clock }) => {
    if (reduced) return;
    refs.current.forEach((g, i) => g && (g.position.y = CORNERS[i][1] + Math.sin(clock.elapsedTime * 0.9 + i * 1.7) * 0.09));
  });
  return (
    <>
      {CORNERS.map((pos, i) => (
        <group key={i} position={pos} ref={(g) => void (g && (refs.current[i] = g))}>
          <ServiceModule index={i} theme={theme} lowPower={lowPower} hl={hl} scale={0.85} labelOffset={[0, i < 2 ? 0.72 : -0.72, 0]} />
        </group>
      ))}
    </>
  );
}

function Scene({ theme, lowPower, reducedMotion }: SceneProps) {
  const hl = useHighlight();
  return (
    <Tilt reduced={reducedMotion}>
      <Blocks theme={theme} lowPower={lowPower} reduced={reducedMotion} />
      <Corners theme={theme} lowPower={lowPower} reduced={reducedMotion} hl={hl} />
    </Tilt>
  );
}

export default function BlocksScene(p: SceneProps) {
  return (
    <Stage {...p} camera={{ position: [0, 0, 7.6], fov: 42 }}>
      <Scene {...p} />
    </Stage>
  );
}
