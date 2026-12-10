"use client";

import { useSyncExternalStore } from "react";
import type { ServiceSlug } from "@/config/services";

/**
 * Tiny shared store between the 3D scene (inside <Canvas>) and the HTML service labels (outside it).
 * - `active`: which service is highlighted (hover/focus from either side).
 * - `labelPositions`: screen-space positions written by the scene every frame, read by labels via refs.
 */
let active: ServiceSlug | null = null;
const listeners = new Set<() => void>();

export const heroStore = {
  getActive: () => active,
  setActive(slug: ServiceSlug | null) {
    if (active === slug) return;
    active = slug;
    listeners.forEach((l) => l());
  },
  subscribe(l: () => void) {
    listeners.add(l);
    return () => {
      listeners.delete(l);
    };
  },
  /** DOM nodes of the HTML labels, positioned by the scene. */
  labelEls: new Map<ServiceSlug, HTMLElement>(),
};

export function useActiveService() {
  return useSyncExternalStore(heroStore.subscribe, heroStore.getActive, () => null);
}
