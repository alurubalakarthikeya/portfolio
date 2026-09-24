import * as THREE from "three";

/** The six things hidden in the world. */
export type MemoryId =
    | "headphones"
    | "camera"
    | "filmreel"
    | "notebook"
    | "controller"
    | "dog";

export interface MemoryDef {
    id: MemoryId;
    label: string;
    text: string;
    /** world position (y is filled from the terrain height) */
    position: [number, number, number];
    /** how close the player must be to interact */
    radius: number;
    /** camera height for the small floating "E" badge */
    badgeHeight: number;
}

export type QualityTier = "high" | "medium" | "low";

export interface QualitySettings {
    tier: QualityTier;
    pixelRatioCap: number;
    antialias: boolean;
    shadows: boolean;
    shadowMapSize: number;
    grass: number;
    stars: number;
    motes: number;
    flowers: number;
}

export function qualitySettings(tier: QualityTier): QualitySettings {
    if (tier === "low") {
        return {
            tier,
            pixelRatioCap: 1,
            antialias: false,
            shadows: false,
            shadowMapSize: 512,
            grass: 240,
            stars: 380,
            motes: 32,
            flowers: 14,
        };
    }
    if (tier === "medium") {
        return {
            tier,
            pixelRatioCap: 1.6,
            antialias: true,
            shadows: true,
            shadowMapSize: 1024,
            grass: 560,
            stars: 620,
            motes: 54,
            flowers: 20,
        };
    }
    return {
        tier,
        pixelRatioCap: 2,
        antialias: true,
        shadows: true,
        shadowMapSize: 2048,
        grass: 980,
        stars: 820,
        motes: 72,
        flowers: 26,
    };
}

/** Portrait / landscape / tablet / desktop all get their own framing. */
export type ViewportMode = "desktop" | "tablet" | "mobile-portrait" | "mobile-landscape";

export function viewportMode(width: number, height: number, coarse: boolean): ViewportMode {
    const short = Math.min(width, height);
    if (coarse || width < 820) {
        if (short < 560 && height >= width) return "mobile-portrait";
        if (height > width) return "mobile-portrait";
        return "mobile-landscape";
    }
    if (width < 1180) return "tablet";
    return "desktop";
}

export type Collider =
    | { kind: "circle"; x: number; z: number; r: number; enabled: boolean; id?: string }
    | { kind: "box"; x: number; z: number; hx: number; hz: number; enabled: boolean; id?: string };

export interface EngineEvents {
    /** a memory was found */
    onDiscovery: (id: MemoryId, found: number, total: number, text: string) => void;
    /** player is close to an interactable (label) or moved away (null) */
    onNearby: (label: string | null, id: MemoryId | null) => void;
    /** reached the hill viewpoint with everything found */
    onViewpoint: () => void;
    /** performance degraded */
    onPerf: (level: "reduced" | "poor") => void;
    /** soft white flash (camera memory) */
    onFlash: () => void;
    onReady: () => void;
    onFatal: (reason: string) => void;
    /** a footstep landed (used for the quiet footstep audio) */
    onStep?: () => void;
    /** the player asked for sound on/off with the m key */
    onToggleSound?: () => void;
    /** escape pressed */
    onEscape?: () => void;
}

export interface Mutable {
    [key: string]: unknown;
}

export type V3 = THREE.Vector3;
