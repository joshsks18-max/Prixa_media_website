"use client";

import { Canvas, useFrame, useThree, type ThreeElements } from "@react-three/fiber";
import { Environment, Lightformer, RoundedBox } from "@react-three/drei";
import { useEffect, useMemo, useRef, type ReactNode } from "react";
import * as THREE from "three";
import { services, type Service } from "@/config/services";

export const ORANGE = "#ff7a00";
export const ORANGE_SOFT = "#ffa64d";

export type Theme = "light" | "dark";
export interface SceneProps {
  theme: Theme;
  lowPower: boolean;
  reducedMotion: boolean;
  running: boolean;
}

export const palette = {
  light: { main: "#2f5ff0", deep: "#2453E6", soft: "#8fb2ff", glass: "#cfe0ff", line: "#2453E6", env: "#eaf0ff", lattice: "#8fb2ff" },
  dark: { main: "#5b7ff5", deep: "#6488FF", soft: "#a5c7ff", glass: "#2a3d6b", line: "#6488FF", env: "#101827", lattice: "#3a5bc4" },
};

/**
 * Shared highlight state: hovering a module or its label highlights it; when idle the highlight
 * walks through the four services so the scene always shows they are connected.
 */
export const labStore = { hovered: -1, labels: [] as (HTMLElement | null)[] };

export function setLabHover(i: number) {
  labStore.hovered = i;
}

export function useHighlight() {
  const active = useRef(0);
  useFrame(({ clock }) => {
    active.current = labStore.hovered >= 0 ? labStore.hovered : Math.floor(clock.elapsedTime / 2.6) % 4;
  });
  return { active, setHover: setLabHover };
}

export function Metal({ color, lowPower, emissive = "#000000", ei = 0.35 }: { color: string; lowPower: boolean; emissive?: string; ei?: number }) {
  return (
    <meshPhysicalMaterial
      color={color}
      metalness={lowPower ? 0.55 : 0.75}
      roughness={0.24}
      clearcoat={lowPower ? 0 : 1}
      clearcoatRoughness={0.18}
      emissive={emissive}
      emissiveIntensity={ei}
      envMapIntensity={1.1}
    />
  );
}

/** The same four service forms as the current hero, so every concept stays in one family. */
export function MotifShape({ motif, color, glass, lowPower }: { motif: Service["motif"]; color: string; glass: string; lowPower: boolean }) {
  const seg = lowPower ? 16 : 32;
  switch (motif) {
    case "identity":
      return (
        <>
          <mesh>
            <sphereGeometry args={[0.34, seg, seg]} />
            <Metal color={color} lowPower={lowPower} />
          </mesh>
          <mesh rotation={[Math.PI / 2.6, 0.3, 0]}>
            <torusGeometry args={[0.52, 0.03, 12, seg * 2]} />
            <Metal color={glass} lowPower={lowPower} />
          </mesh>
        </>
      );
    case "signal":
      return (
        <>
          <mesh>
            <coneGeometry args={[0.34, 0.62, 4]} />
            <Metal color={color} lowPower={lowPower} />
          </mesh>
          <mesh position={[0, -0.42, 0]} rotation={[Math.PI / 2, 0, 0]}>
            <torusGeometry args={[0.36, 0.02, 8, seg * 2]} />
            <Metal color={glass} lowPower={lowPower} />
          </mesh>
        </>
      );
    case "interface":
      return (
        <>
          <RoundedBox args={[0.78, 0.54, 0.08]} radius={0.04} smoothness={lowPower ? 2 : 4}>
            <Metal color={color} lowPower={lowPower} />
          </RoundedBox>
          <RoundedBox args={[0.5, 0.34, 0.06]} radius={0.03} position={[0.16, -0.1, 0.12]} smoothness={2}>
            <meshPhysicalMaterial color={glass} roughness={0.1} metalness={0.2} transparent opacity={0.85} />
          </RoundedBox>
        </>
      );
    case "flow":
      return (
        <>
          <mesh>
            <torusGeometry args={[0.3, 0.1, seg / 2, seg * 2]} />
            <Metal color={color} lowPower={lowPower} />
          </mesh>
          <mesh rotation={[0, Math.PI / 2, 0]}>
            <torusGeometry args={[0.3, 0.035, 8, seg * 2]} />
            <Metal color={glass} lowPower={lowPower} />
          </mesh>
        </>
      );
  }
}

/**
 * A service module: its 3D form, spinning, scaling up when highlighted, plus an HTML label link.
 * Labels only show on large screens; phones get the plain list under the visual.
 */
export function ServiceModule({
  index,
  theme,
  lowPower,
  hl,
  labelOffset = [0, -0.72, 0],
  scale = 1,
  spin = 0.35,
}: {
  index: number;
  theme: Theme;
  lowPower: boolean;
  hl: ReturnType<typeof useHighlight>;
  labelOffset?: [number, number, number];
  scale?: number;
  spin?: number;
}) {
  const s = services[index];
  const c = palette[theme];
  const g = useRef<THREE.Group>(null);
  const anchor = useRef<THREE.Object3D>(null);
  const ring = useRef<THREE.Mesh>(null);
  const tmp = useMemo(() => new THREE.Vector3(), []);
  const { camera, size } = useThree();
  useFrame(({ clock }, dt) => {
    const on = hl.active.current === index;
    if (g.current) {
      g.current.rotation.y += dt * (on ? 1.1 : spin);
      g.current.rotation.x = Math.sin(clock.elapsedTime * 0.5 + index) * 0.25;
      const k = THREE.MathUtils.damp(g.current.scale.x, scale * (on ? 1.2 : 1), 8, dt);
      g.current.scale.setScalar(k);
    }
    if (ring.current) {
      const m = ring.current.material as THREE.MeshBasicMaterial;
      m.opacity = THREE.MathUtils.damp(m.opacity, on ? 0.95 : 0, 6, dt);
      ring.current.rotation.z += dt * 0.8;
      ring.current.quaternion.copy(camera.quaternion);
    }
    // Project the label anchor to screen space for the HTML label outside the canvas.
    const el = labStore.labels[index];
    if (el && anchor.current) {
      anchor.current.getWorldPosition(tmp).project(camera);
      const x = (tmp.x * 0.5 + 0.5) * size.width;
      const y = (-tmp.y * 0.5 + 0.5) * size.height;
      el.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0)`;
      el.style.opacity = "1";
      el.dataset.on = on ? "true" : "false";
    }
  });
  return (
    <group>
      <mesh ref={ring}>
        <ringGeometry args={[0.6 * scale, 0.64 * scale, 64, 1, 0, Math.PI * 1.6]} />
        <meshBasicMaterial color={ORANGE} transparent opacity={0} depthWrite={false} side={THREE.DoubleSide} toneMapped={false} />
      </mesh>
      <group
        ref={g}
        onPointerOver={(e) => {
          e.stopPropagation();
          hl.setHover(index);
          document.body.style.cursor = "pointer";
        }}
        onPointerOut={() => {
          hl.setHover(-1);
          document.body.style.cursor = "";
        }}
      >
        <MotifShape motif={s.motif} color={c.main} glass={c.glass} lowPower={lowPower} />
        <mesh visible={false}>
          <sphereGeometry args={[0.62, 8, 8]} />
        </mesh>
      </group>
      <object3D ref={anchor} position={labelOffset} />
    </group>
  );
}

/** HTML service labels (real links), positioned every frame by the scene. Large screens only. */
export function ServiceLabels() {
  return (
    <ul className="pointer-events-none absolute inset-0 hidden lg:block" aria-label="Our four services">
      {services.map((s, i) => (
        <li
          key={s.slug}
          ref={(el) => {
            labStore.labels[i] = el;
          }}
          className="absolute left-0 top-0 size-0 opacity-0 transition-opacity duration-500 [&[data-on=true]_a]:border-[#ff7a00] [&[data-on=true]_a]:bg-[#ff7a00] [&[data-on=true]_a]:text-white"
        >
          <a
            href={s.href}
            onPointerEnter={() => setLabHover(i)}
            onPointerLeave={() => setLabHover(-1)}
            onFocus={() => setLabHover(i)}
            onBlur={() => setLabHover(-1)}
            className="pointer-events-auto absolute left-0 top-0 inline-flex -translate-x-1/2 -translate-y-1/2 items-center gap-2 whitespace-nowrap rounded-full border border-line bg-surface/90 px-3.5 py-1.5 text-sm font-semibold text-ink shadow-[0_8px_24px_-14px_hsl(var(--shadow-color)/0.5)] backdrop-blur-sm transition-colors duration-300"
          >
            <span aria-hidden="true" className="size-1.5 rounded-full bg-current opacity-70" />
            {s.name}
          </a>
        </li>
      ))}
    </ul>
  );
}

/** Cursor-responsive tilt for the whole scene. */
export function Tilt({ children, x = 0.12, y = 0.18, reduced }: { children: ReactNode; x?: number; y?: number; reduced: boolean }) {
  const g = useRef<THREE.Group>(null);
  useFrame(({ pointer }, dt) => {
    if (!g.current || reduced) return;
    g.current.rotation.x = THREE.MathUtils.damp(g.current.rotation.x, -pointer.y * x, 3, dt);
    g.current.rotation.y = THREE.MathUtils.damp(g.current.rotation.y, pointer.x * y, 3, dt);
  });
  return <group ref={g}>{children}</group>;
}

function Gate({ running }: { running: boolean }) {
  const { invalidate } = useThree();
  useEffect(() => {
    if (!running) invalidate();
  }, [running, invalidate]);
  return null;
}

/** Same rendering setup as the current hero: studio lighting with a procedural environment, no downloads. */
export function Stage({
  theme,
  lowPower,
  reducedMotion,
  running,
  camera = { position: [0, 0, 7.2], fov: 42 },
  children,
}: SceneProps & { camera?: { position: [number, number, number]; fov: number }; children: ReactNode }) {
  const c = palette[theme];
  return (
    <Canvas
      dpr={lowPower ? [1, 1.25] : [1, 1.75]}
      frameloop={running && !reducedMotion ? "always" : "demand"}
      camera={camera}
      gl={{ antialias: !lowPower, alpha: true, powerPreference: lowPower ? "low-power" : "high-performance" }}
      onCreated={({ gl }) => {
        gl.toneMapping = THREE.ACESFilmicToneMapping;
        gl.setClearColor(0x000000, 0);
      }}
      style={{ touchAction: "pan-y" }}
    >
      <Gate running={running} />
      <ambientLight intensity={theme === "dark" ? 0.35 : 0.6} />
      <directionalLight position={[4, 5, 6]} intensity={theme === "dark" ? 1.6 : 2.2} />
      <directionalLight position={[-5, -2, -4]} intensity={0.8} color="#a5c7ff" />
      <directionalLight position={[3, -4, 2]} intensity={0.5} color={ORANGE_SOFT} />
      <Environment resolution={lowPower ? 32 : 128} frames={1}>
        <color attach="background" args={[c.env]} />
        <Lightformer form="rect" intensity={3} position={[0, 4, 4]} scale={[8, 3, 1]} color="#ffffff" />
        <Lightformer form="rect" intensity={1.5} position={[-5, 0, 2]} rotation-y={Math.PI / 2} scale={[6, 2, 1]} color="#a5c7ff" />
        <Lightformer form="ring" intensity={2} position={[5, 1, -2]} rotation-y={-Math.PI / 2} scale={3} color="#ffd2a3" />
      </Environment>
      {children}
    </Canvas>
  );
}

/** Glowing dot used for pulses and sparks. */
export function Spark({ r = 0.055, color = ORANGE_SOFT, ...props }: { r?: number; color?: string } & ThreeElements["mesh"]) {
  return (
    <mesh {...props}>
      <sphereGeometry args={[r, 12, 12]} />
      <meshBasicMaterial color={color} toneMapped={false} />
    </mesh>
  );
}
