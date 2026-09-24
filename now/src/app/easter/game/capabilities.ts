import { viewportMode } from "./types";
import type { QualityTier, ViewportMode } from "./types";

/** Is WebGL even usable? Used to pick the lightweight fallback. */
export function webglSupported(): boolean {
    try {
        const canvas = document.createElement("canvas");
        const gl =
            canvas.getContext("webgl2") ||
            canvas.getContext("webgl") ||
            (canvas.getContext("experimental-webgl") as unknown);
        return !!gl;
    } catch {
        return false;
    }
}

export function isCoarsePointer(): boolean {
    try {
        return window.matchMedia("(pointer: coarse)").matches;
    } catch {
        return false;
    }
}

export function isTouchDevice(): boolean {
    return isCoarsePointer() || (navigator.maxTouchPoints ?? 0) > 0;
}

/** Cheap heuristic: weaker device -> fewer pixels, no shadows, less scatter. */
export function detectQuality(): QualityTier {
    const coarse = isCoarsePointer();
    const cores = navigator.hardwareConcurrency ?? 4;
    const memory = (navigator as unknown as { deviceMemory?: number }).deviceMemory;
    const smallest = Math.min(window.innerWidth, window.innerHeight);

    if (coarse && (cores <= 4 || smallest < 480)) return "low";
    if (cores <= 4 || (memory !== undefined && memory <= 4)) return "medium";
    if (window.innerWidth < 1180) return "medium";
    return "high";
}

export function currentViewport(): ViewportMode {
    return viewportMode(window.innerWidth, window.innerHeight, isCoarsePointer());
}
