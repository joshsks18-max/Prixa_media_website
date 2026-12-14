"use client";

import dynamic from "next/dynamic";
import { Hero3DShell } from "@/components/hero-lab/three/Shell";

const Scene = dynamic(() => import("@/components/hero-lab/three/NetworkScene"), { ssr: false });

export default function Page() {
  return <Hero3DShell Scene={Scene} />;
}
