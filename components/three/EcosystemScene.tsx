"use client";

import { Canvas, useFrame, useThree, type ThreeEvent } from "@react-three/fiber";
import { Environment, Lightformer, QuadraticBezierLine, RoundedBox } from "@react-three/drei";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import { services, type ServiceSlug } from "@/config/services";
import { heroStore } from "@/lib/three/hero-store";

type QuadLine = THREE.Object3D & {
  setPoints: (a: THREE.Vector3, b: THREE.Vector3, m: THREE.Vector3) => void;
  material: THREE.Material & { dashOffset: number; opacity: number; color: THREE.Color; linewidth: number };
};

export interface SceneProps {
  theme: "light" | "dark";
  lowPower: boolean;
  reducedMotion: boolean;
  /** When false the render loop stops entirely (offscreen or hidden tab). */
  running: boolean;
  onReady?: () => void;
  /** Mobile browsers can drop the 3D context under memory pressure; the hero then shows the poster. */
  onContextLost?: () => void;
}

const palette = {
  light: {
    core: "#2453E6",
    coreEmissive: "#0d1f66",
    module: "#2f5ff0",
    moduleActive: "#1c43c2",
    glass: "#cfe0ff",
    line: "#2453E6",
    lattice: "#8fb2ff",
    pulse: "#2453E6",
    envTint: "#eaf0ff",
  },
  dark: {
    core: "#6488FF",
    coreEmissive: "#1a2d7a",
    module: "#5b7ff5",
    moduleActive: "#9db4ff",
    glass: "#2a3d6b",
    line: "#6488FF",
    lattice: "#3a5bc4",
    pulse: "#a5c7ff",
    envTint: "#101827",
  },
};

/** Base orbital layout: four modules around the core, slightly tilted for depth. */
const ORBIT_RADIUS = 2.35;
const BASE_ANGLES: Record<ServiceSlug, number> = {
  "personal-branding": Math.PI * 0.78,
  "digital-marketing": Math.PI * 0.22,
  "web-development": -Math.PI * 0.22,
  "business-automation": -Math.PI * 0.78,
};

// PREVIEW
const previews: Record<string, Partial<(typeof palette)["light"]>> = {
  orange: { pulse: "#ff7a00", moduleActive: "#ff7a00" },
  navy: { core: "#1d3a8f", module: "#24418f", moduleActive: "#2453E6", line: "#1d3a8f", pulse: "#2453E6" },
  sky: { core: "#ff7a00", coreEmissive: "#7a2c00", module: "#ff7a00", moduleActive: "#0b3f8a", glass: "#ffffff", line: "#0b3f8a", lattice: "#ffffff", pulse: "#ffffff", envTint: "#fff3e6" },
  royal: { core: "#f28500", coreEmissive: "#7a3a00", module: "#f28500", moduleActive: "#fff6e0", glass: "#fff6e0", line: "#fff6e0", lattice: "#ffdca8", pulse: "#fff6e0", envTint: "#fff3e0" },
  green: { core: "#0e5a47", coreEmissive: "#04261d", module: "#14705a", moduleActive: "#ffb81c", glass: "#cfe8dd", line: "#0e5a47", lattice: "#7fbfa8", pulse: "#ffb81c", envTint: "#e6f3ed" },
};
function previewPalette(theme: "light" | "dark") {
  return { ...palette[theme], ...(theme === "light" ? previews[document.documentElement.dataset.palette ?? ""] : {}) };
}

function modulePosition(slug: ServiceSlug, sway: number, time: number, target: THREE.Vector3, reduced: boolean) {
  const a = BASE_ANGLES[slug] + sway;
  const idx = services.findIndex((s) => s.slug === slug);
  const bob = reduced ? 0 : Math.sin(time * 0.9 + idx * 1.7) * 0.09;
  // Ellipse in the X/Y plane with Z depth so modules pass slightly in front of / behind the core.
  target.set(Math.cos(a) * ORBIT_RADIUS * 1.05, Math.sin(a) * ORBIT_RADIUS * 0.72 + bob, Math.sin(a * 2) * 0.35);
  return target;
}

function Ecosystem({ theme, lowPower, reducedMotion }: Omit<SceneProps, "running" | "onReady" | "onContextLost">) {
  const c = previewPalette(theme); // PREVIEW
  const router = useRouter();
  const root = useRef<THREE.Group>(null);
  const core = useRef<THREE.Mesh>(null);
  const lattice = useRef<THREE.Mesh>(null);
  const ring = useRef<THREE.Mesh>(null);
  const modules = useRef<Partial<Record<ServiceSlug, THREE.Group>>>({});
  const spokes = useRef<Partial<Record<ServiceSlug, QuadLine>>>({});
  const links = useRef<QuadLine[]>([]);
  const pulses = useRef<THREE.Mesh[]>([]);
  const { camera, size, pointer } = useThree();
  const tmp = useMemo(() => new THREE.Vector3(), []);
  const positions = useMemo(
    () => Object.fromEntries(services.map((s) => [s.slug, new THREE.Vector3()])) as Record<ServiceSlug, THREE.Vector3>,
    [],
  );
  const origin = useMemo(() => new THREE.Vector3(0, 0, 0), []);
  const mid = useMemo(() => new THREE.Vector3(), []);
  const curve = useMemo(() => new THREE.QuadraticBezierCurve3(new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()), []);
  const sway = useRef(0);
  const hovered = useRef<ServiceSlug | null>(null);

  const segments = lowPower ? 16 : 32;

  useFrame((state, delta) => {
    const t = state.clock.elapsedTime;
    const active = heroStore.getActive();

    // Gentle back-and-forth orbit; pauses while a module is highlighted.
    if (!reducedMotion && !active) sway.current = Math.sin(t * 0.16) * 0.32;

    // Cursor-responsive tilt (desktop pointer only — pointer stays 0 on touch until a tap).
    if (root.current && !reducedMotion) {
      const tx = pointer.y * 0.12;
      const ty = pointer.x * 0.18;
      root.current.rotation.x = THREE.MathUtils.damp(root.current.rotation.x, tx, 3, delta);
      root.current.rotation.y = THREE.MathUtils.damp(root.current.rotation.y, ty, 3, delta);
    }

    if (!reducedMotion) {
      if (core.current) {
        core.current.rotation.y += delta * 0.25;
        core.current.rotation.x = Math.sin(t * 0.3) * 0.2;
        core.current.position.y = Math.sin(t * 0.8) * 0.06;
      }
      if (lattice.current) {
        lattice.current.rotation.y -= delta * 0.12;
        lattice.current.rotation.z += delta * 0.05;
      }
      if (ring.current) ring.current.rotation.z += delta * 0.18;
    }

    for (const s of services) {
      const p = modulePosition(s.slug, sway.current, t, positions[s.slug], reducedMotion);
      const g = modules.current[s.slug];
      if (g) {
        g.position.copy(p);
        const targetScale = active === s.slug ? 1.18 : active ? 0.92 : 1;
        const sc = THREE.MathUtils.damp(g.scale.x, targetScale, 8, delta);
        g.scale.setScalar(sc);
        if (!reducedMotion) {
          g.rotation.y += delta * (active === s.slug ? 0.9 : 0.35);
          g.rotation.x = Math.sin(t * 0.5 + p.x) * 0.25;
        }
      }
      // Spoke: core -> module, bowed outward.
      const spoke = spokes.current[s.slug];
      if (spoke) {
        mid.copy(p).multiplyScalar(0.5).add(tmp.set(0, 0, 0.9));
        spoke.setPoints(origin, p, mid);
        const on = active === s.slug;
        spoke.material.opacity = THREE.MathUtils.damp(spoke.material.opacity, on ? 1 : active ? 0.25 : 0.6, 6, delta);
        if (!reducedMotion) spoke.material.dashOffset -= delta * (on ? 1.6 : 0.6);
      }
    }

    // Ring links between neighbouring modules — the services are interconnected, not separate.
    const order = services.map((s) => s.slug);
    links.current.forEach((line, i) => {
      if (!line) return;
      const a = positions[order[i]];
      const b = positions[order[(i + 1) % order.length]];
      mid.copy(a).add(b).multiplyScalar(0.5).multiplyScalar(1.28);
      line.setPoints(a, b, mid);
      if (!reducedMotion) line.material.dashOffset += delta * 0.35;
    });

    // Pulses travel from the core outward along each spoke.
    pulses.current.forEach((m, i) => {
      if (!m) return;
      const slug = order[i % order.length];
      const p = positions[slug];
      mid.copy(p).multiplyScalar(0.5).add(tmp.set(0, 0, 0.9));
      curve.v0.copy(origin);
      curve.v1.copy(mid);
      curve.v2.copy(p);
      const speed = active === slug ? 0.5 : 0.22;
      const u = reducedMotion ? 0.55 : (t * speed + i * 0.37) % 1;
      curve.getPoint(u, m.position);
      const s = Math.sin(u * Math.PI) * (active === slug ? 1.4 : 1);
      m.scale.setScalar(Math.max(0.001, s));
    });

    // Project module positions to screen space for the HTML labels outside the canvas.
    for (const s of services) {
      const el = heroStore.labelEls.get(s.slug);
      if (!el || !root.current) continue;
      tmp.copy(positions[s.slug]).applyMatrix4(root.current.matrixWorld).project(camera);
      const x = (tmp.x * 0.5 + 0.5) * size.width;
      const y = (-tmp.y * 0.5 + 0.5) * size.height;
      if (el.dataset.tracked !== "true") {
        el.style.left = "0px";
        el.style.top = "0px";
        el.dataset.tracked = "true";
      }
      el.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0)`;
    }
  });

  const onOver = (slug: ServiceSlug) => (e: ThreeEvent<PointerEvent>) => {
    e.stopPropagation();
    hovered.current = slug;
    heroStore.setActive(slug);
    document.body.style.cursor = "pointer";
  };
  const onOut = (slug: ServiceSlug) => () => {
    if (hovered.current === slug) {
      hovered.current = null;
      heroStore.setActive(null);
    }
    document.body.style.cursor = "";
  };
  useEffect(() => () => void (document.body.style.cursor = ""), []);

  const metal = (color: string, emissive = "#000000") => (
    <meshPhysicalMaterial
      color={color}
      metalness={lowPower ? 0.55 : 0.75}
      roughness={0.24}
      clearcoat={lowPower ? 0 : 1}
      clearcoatRoughness={0.18}
      emissive={emissive}
      emissiveIntensity={0.35}
      envMapIntensity={1.1}
    />
  );

  return (
    <group ref={root}>
      {/* Core: faceted sculpture inside a slow lattice and orbit ring */}
      <mesh ref={core}>
        <icosahedronGeometry args={[0.82, 1]} />
        <meshPhysicalMaterial
          color={c.core}
          metalness={0.8}
          roughness={0.18}
          clearcoat={lowPower ? 0 : 1}
          clearcoatRoughness={0.12}
          emissive={c.coreEmissive}
          emissiveIntensity={0.4}
          flatShading
          envMapIntensity={1.3}
        />
      </mesh>
      <mesh ref={lattice}>
        <icosahedronGeometry args={[1.22, 1]} />
        <meshBasicMaterial color={c.lattice} wireframe transparent opacity={theme === "dark" ? 0.35 : 0.45} />
      </mesh>
      <mesh ref={ring} rotation={[Math.PI / 2.4, 0, 0]}>
        <torusGeometry args={[1.55, 0.012, 8, lowPower ? 64 : 128]} />
        <meshBasicMaterial color={c.line} transparent opacity={0.55} />
      </mesh>
      <mesh rotation={[Math.PI / 2.4, 0, 0]}>
        <ringGeometry args={[1.38, 1.5, lowPower ? 48 : 96]} />
        <meshBasicMaterial color={c.glass} transparent opacity={theme === "dark" ? 0.25 : 0.4} side={THREE.DoubleSide} />
      </mesh>

      {/* Spokes and interconnections */}
      {services.map((s) => (
        <QuadraticBezierLine
          key={`spoke-${s.slug}`}
          ref={(r) => {
            if (r) spokes.current[s.slug] = r as unknown as QuadLine;
          }}
          start={[0, 0, 0]}
          end={[1, 0, 0]}
          color={c.line}
          lineWidth={1.6}
          dashed
          dashScale={6}
          dashSize={0.6}
          gapSize={0.35}
          transparent
          opacity={0.6}
        />
      ))}
      {services.map((s, i) => (
        <QuadraticBezierLine
          key={`link-${s.slug}`}
          ref={(r) => {
            if (r) links.current[i] = r as unknown as QuadLine;
          }}
          start={[0, 0, 0]}
          end={[1, 0, 0]}
          color={c.lattice}
          lineWidth={1}
          dashed
          dashScale={10}
          dashSize={0.25}
          gapSize={0.5}
          transparent
          opacity={0.55}
        />
      ))}
      {Array.from({ length: lowPower ? 4 : 8 }).map((_, i) => (
        <mesh key={`pulse-${i}`} ref={(m) => void (m && (pulses.current[i] = m))}>
          <sphereGeometry args={[0.055, 12, 12]} />
          <meshBasicMaterial color={c.pulse} toneMapped={false} />
        </mesh>
      ))}

      {/* Four service modules — each a distinct form */}
      {services.map((s) => {
        const color = c.module;
        return (
          <group
            key={s.slug}
            ref={(g) => {
              if (g) modules.current[s.slug] = g;
            }}
            onPointerOver={onOver(s.slug)}
            onPointerOut={onOut(s.slug)}
            onClick={(e) => {
              e.stopPropagation();
              router.push(s.href);
            }}
          >
            {s.motif === "identity" && (
              <>
                <mesh>
                  <sphereGeometry args={[0.34, segments, segments]} />
                  {metal(color)}
                </mesh>
                <mesh rotation={[Math.PI / 2.6, 0.3, 0]}>
                  <torusGeometry args={[0.52, 0.03, 12, segments * 2]} />
                  {metal(c.glass)}
                </mesh>
              </>
            )}
            {s.motif === "signal" && (
              <>
                <mesh rotation={[0, 0, 0]}>
                  <coneGeometry args={[0.34, 0.62, 4]} />
                  {metal(color)}
                </mesh>
                <mesh position={[0, -0.42, 0]} rotation={[Math.PI / 2, 0, 0]}>
                  <torusGeometry args={[0.36, 0.02, 8, segments * 2]} />
                  {metal(c.glass)}
                </mesh>
              </>
            )}
            {s.motif === "interface" && (
              <>
                <RoundedBox args={[0.78, 0.54, 0.08]} radius={0.04} smoothness={lowPower ? 2 : 4}>
                  {metal(color)}
                </RoundedBox>
                <RoundedBox args={[0.5, 0.34, 0.06]} radius={0.03} position={[0.16, -0.1, 0.12]} smoothness={2}>
                  <meshPhysicalMaterial color={c.glass} roughness={0.1} metalness={0.2} transparent opacity={0.85} />
                </RoundedBox>
              </>
            )}
            {s.motif === "flow" && (
              <>
                <mesh>
                  <torusGeometry args={[0.3, 0.1, segments / 2, segments * 2]} />
                  {metal(color)}
                </mesh>
                <mesh rotation={[0, Math.PI / 2, 0]}>
                  <torusGeometry args={[0.3, 0.035, 8, segments * 2]} />
                  {metal(c.glass)}
                </mesh>
              </>
            )}
            {/* Invisible, larger hit area for easier hovering */}
            <mesh visible={false}>
              <sphereGeometry args={[0.62, 8, 8]} />
            </mesh>
          </group>
        );
      })}
    </group>
  );
}

function FrameGate({ running, reducedMotion }: { running: boolean; reducedMotion: boolean }) {
  const { invalidate } = useThree();
  // In reduced-motion / paused mode the canvas renders on demand; re-render when highlight changes.
  useEffect(() => heroStore.subscribe(() => invalidate()), [invalidate]);
  useEffect(() => {
    if (!running || reducedMotion) invalidate();
  }, [running, reducedMotion, invalidate]);
  return null;
}

export default function EcosystemScene({ theme, lowPower, reducedMotion, running, onReady, onContextLost }: SceneProps) {
  const [dpr] = useState<[number, number]>(() => (lowPower ? [1, 1.25] : [1, 1.75]));
  const c = palette[theme];
  return (
    <Canvas
      dpr={dpr}
      frameloop={running && !reducedMotion ? "always" : "demand"}
      camera={{ position: [0, 0, 7.2], fov: 42 }}
      gl={{ antialias: !lowPower, alpha: true, powerPreference: lowPower ? "low-power" : "high-performance" }}
      onCreated={({ gl }) => {
        gl.toneMapping = THREE.ACESFilmicToneMapping;
        gl.setClearColor(0x000000, 0);
        gl.domElement.addEventListener(
          "webglcontextlost",
          (e) => {
            e.preventDefault();
            onContextLost?.();
          },
          { once: true },
        );
        onReady?.();
      }}
      style={{ touchAction: "pan-y" }}
      aria-hidden="true"
    >
      <FrameGate running={running} reducedMotion={reducedMotion} />
      <ambientLight intensity={theme === "dark" ? 0.35 : 0.6} />
      <directionalLight position={[4, 5, 6]} intensity={theme === "dark" ? 1.6 : 2.2} />
      <directionalLight position={[-5, -2, -4]} intensity={0.8} color="#a5c7ff" />
      {/* Procedural studio environment: no HDR download, rendered once. */}
      <Environment resolution={lowPower ? 32 : 128} frames={1}>
        <color attach="background" args={[c.envTint]} />
        <Lightformer form="rect" intensity={3} position={[0, 4, 4]} scale={[8, 3, 1]} color="#ffffff" />
        <Lightformer form="rect" intensity={1.5} position={[-5, 0, 2]} rotation-y={Math.PI / 2} scale={[6, 2, 1]} color="#a5c7ff" />
        <Lightformer form="ring" intensity={2} position={[5, 1, -2]} rotation-y={-Math.PI / 2} scale={3} color="#eaf0ff" />
      </Environment>
      <Ecosystem theme={theme} lowPower={lowPower} reducedMotion={reducedMotion} />
    </Canvas>
  );
}
