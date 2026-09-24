import { CABIN, GATE_Z, PLAZA, POND, VIEWPOINT, heightAt } from "./terrain";

export interface Spot {
    x: number;
    z: number;
}

export interface TreeSpot extends Spot {
    scale: number;
    round: boolean;
}

export const GATE_X = 2.2;
export const PASS_MIN = GATE_X - 1.5;
export const PASS_MAX = GATE_X + 1.5;
export const RIDGE_MIN = -14;
export const RIDGE_MAX = 16;

export const LAYOUT = {
    spawn: { x: 0.4, z: 10.5 } as Spot,
    cabin: { x: CABIN.x, z: CABIN.z } as Spot,
    campfire: { x: -5.6, z: 3.6 } as Spot,
    pondBench: { x: 11.2, z: 0.3 } as Spot,
    viewpointBench: { x: VIEWPOINT.x, z: VIEWPOINT.z } as Spot,
    viewpointTree: { x: 6.9, z: -38.2 } as Spot,
    gate: { x: GATE_X, z: GATE_Z } as Spot,
    lanterns: [
        { x: -13.9, z: -6.9 },
        { x: -20.5, z: -6.9 },
    ] as Spot[],
    trees: [
        { x: -24, z: 3, scale: 1.15, round: false },
        { x: -21, z: -6, scale: 1.0, round: true },
        { x: -26, z: 12, scale: 1.25, round: false },
        { x: -14, z: 16, scale: 0.95, round: true },
        { x: -2, z: 19, scale: 1.1, round: false },
        { x: 12, z: 20, scale: 1.2, round: true },
        { x: 22, z: 14, scale: 1.05, round: false },
        { x: 26, z: 2, scale: 1.3, round: true },
        { x: 23, z: -10, scale: 1.0, round: false },
        { x: 16, z: -19, scale: 1.15, round: true },
        { x: 8.5, z: -24.5, scale: 1.0, round: false },
        { x: -6.5, z: -24, scale: 1.1, round: true },
        { x: -15, z: -20, scale: 1.2, round: false },
        { x: -24, z: -14, scale: 1.05, round: true },
        { x: -9.6, z: -6.2, scale: 0.85, round: false },
        { x: -27, z: -2, scale: 1.15, round: false },
        { x: 6, z: -30, scale: 1.0, round: true },
        { x: -26, z: 22, scale: 1.2, round: false },
        { x: 30, z: 16, scale: 1.1, round: true },
        { x: -31, z: 8, scale: 1.25, round: false },
        { x: 31, z: -14, scale: 1.15, round: false },
        { x: -30, z: -24, scale: 1.3, round: false },
        { x: 14, z: -32, scale: 1.05, round: false },
        { x: -12, z: 27, scale: 1.1, round: true },
        { x: 4, z: 28, scale: 1.2, round: false },
        { x: 26, z: 27, scale: 1.15, round: false },
        { x: -33, z: 20, scale: 1.2, round: false },
        { x: 34, z: 6, scale: 1.1, round: true },
        { x: 28, z: -26, scale: 1.2, round: false },
        { x: -34, z: -14, scale: 1.25, round: true },
        { x: 20, z: 33, scale: 1.1, round: false },
        { x: -20, z: 33, scale: 1.2, round: false },
        { x: 38, z: -2, scale: 1.0, round: false },
        { x: -38, z: 2, scale: 1.0, round: true },
    ] as TreeSpot[],
    rocks: [
        { x: 9.8, z: -16.6, r: 1.5 },
        { x: 11.7, z: -15.1, r: 0.95 },
        { x: 8.3, z: -18.5, r: 0.8 },
        { x: -8.6, z: -15.4, r: 1.2 },
        { x: -7.1, z: -16.9, r: 0.7 },
        { x: 21.5, z: 13.5, r: 1.1 },
        { x: -18, z: 8, r: 0.9 },
        { x: 5, z: -8.5, r: 0.55 },
        { x: -3.5, z: -6.5, r: 0.6 },
        { x: 15, z: 10.5, r: 0.8 },
        { x: -22, z: -2, r: 1.0 },
        { x: 12.2, z: 4.6, r: 0.5 },
    ],
    bushes: [
        { x: -13.5, z: -4.6, r: 0.7 },
        { x: -20.8, z: -4.2, r: 0.75 },
        { x: -15.6, z: -13.8, r: 0.65 },
        { x: 4.6, z: 12.5, r: 0.8 },
        { x: -2, z: 14.5, r: 0.7 },
        { x: 18, z: 15, r: 0.85 },
        { x: -9, z: 19.5, r: 0.75 },
    ],
    flowerPatches: [
        { x: 6, z: 11 },
        { x: 13.5, z: -10 },
        { x: -3, z: 13.5 },
        { x: -12, z: 17 },
        { x: 16, z: 16 },
        { x: -20.5, z: 11 },
        { x: 9, z: 22 },
        { x: -16, z: -17.5 },
        { x: 22, z: -2 },
        { x: 3, z: -13 },
    ] as Spot[],
} as const;

/** the stone path from the clearing, over the pass, up to the viewpoint */
export const PATH_POINTS: Spot[] = [
    { x: 0.2, z: 7.2 },
    { x: 1.4, z: 0.5 },
    { x: 1.9, z: -7 },
    { x: 2.2, z: -15 },
    { x: GATE_X, z: GATE_Z },
    { x: 2.4, z: -28.5 },
    { x: VIEWPOINT.x, z: VIEWPOINT.z - 0.6 },
];

/** keep-out test shared by grass + flower scatter */
export function blockedForScatter(x: number, z: number): boolean {
    if (Math.hypot(x - POND.x, z - POND.z) < POND.r + 0.8) return true;
    if (Math.hypot(x - PLAZA.x, z - PLAZA.z) < PLAZA.r + 0.6) return true;
    const { cabin, campfire, viewpointBench, pondBench } = LAYOUT;
    if (Math.abs(x - cabin.x) < 4.2 && Math.abs(z - cabin.z) < 4.2) return true;
    if (Math.hypot(x - campfire.x, z - campfire.z) < 2.4) return true;
    if (Math.hypot(x - viewpointBench.x, z - viewpointBench.z) < 5) return true;
    if (Math.hypot(x - pondBench.x, z - pondBench.z) < 1.8) return true;
    // the ridge line + its pass
    if (Math.abs(z - GATE_Z) < 1.6 && x > RIDGE_MIN - 2 && x < RIDGE_MAX + 2) return true;
    // path corridor
    if (Math.abs(x - 2) < 1.5 && z < 9 && z > VIEWPOINT.z - 2) return true;
    return false;
}

export function groundAt(x: number, z: number) {
    return heightAt(x, z);
}
