import { viewportMode, type QualityTier, type ViewportMode } from "./types";

export function webglAvailable(): boolean {
    if (typeof window === "undefined") return false;
    try {
        const canvas = document.createElement("canvas");
        let context: RenderingContext | null = canvas.getContext("webgl2");
        if (!context) context = canvas.getContext("webgl") || canvas.getContext("experimental-webgl");
        if (!context) return false;
        const attributes = (context as WebGLRenderingContext).getContextAttributes?.();
        return Boolean(attributes);
    } catch {
        return false;
    }
}

export function isTouchCapable(): boolean {
    if (typeof window === "undefined") return false;
    return (
        window.matchMedia("(pointer: coarse)").matches ||
        (typeof navigator !== "undefined" && navigator.maxTouchPoints > 0)
    );
}

export function detectQuality(): QualityTier {
    if (typeof window === "undefined") return "medium";
    try {
        const coarse = window.matchMedia("(pointer: coarse)").matches;
        const cores = navigator.hardwareConcurrency ?? 4;
        const memory = (navigator as Navigator & { deviceMemory?: number }).deviceMemory;
        const tiny = Math.min(window.innerWidth, window.innerHeight) < 480;

        if (coarse && (cores <= 4 || tiny || (memory !== undefined && memory <= 3))) return "low";
        if (coarse || cores <= 4) return "medium";
        return "high";
    } catch {
        return "medium";
    }
}

export function currentViewportMode(): ViewportMode {
    if (typeof window === "undefined") return "desktop";
    return viewportMode(window.innerWidth, window.innerHeight, isTouchCapable());
}
