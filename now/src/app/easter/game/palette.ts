/**
 * The tiny world uses the exact palette language of the portfolio:
 * deep navy, teal, mint, off-white. Nothing else.
 */

export const C = {
    // sky + distance
    deepNavy: 0x040f24,
    navy: 0x081b3a,
    navyMid: 0x123650,
    navySoft: 0x1c4a72,

    // mint family (the site accent)
    mint: 0x10b981,
    mintDeep: 0x059669,
    mintSoft: 0x7fdcb8,
    mintPale: 0xcbf3e3,

    // teal family (ground + growth)
    teal: 0x2a8a78,
    tealSoft: 0x3fb3a0,
    groundLow: 0x1d5149,
    groundMid: 0x2a7059,
    groundHigh: 0x3d8c6e,

    // neutrals
    offWhite: 0xf1f5f9,
    white: 0xffffff,
    stone: 0x627b86,
    stoneDeep: 0x3a5361,
    wood: 0x6a5443,
    woodDeep: 0x473a30,

    // life
    foliage: 0x235f4f,
    foliageAlt: 0x2c755c,
    foliageDeep: 0x1a4f47,
    water: 0x35a99c,
    petal: 0xf3fbf6,
    ember: 0xffd9a0,
} as const;

/** Same palette as CSS strings for the DOM layer of the HUD. */
export const CSS = {
    mint: "#10b981",
    mintDeep: "#059669",
    mintSoft: "#7fdcb8",
    mintPale: "#cbf3e3",
    navy: "rgba(4,15,36,0.78)",
    navySoft: "rgba(8,27,58,0.66)",
    border: "rgba(16,185,129,0.35)",
    text: "#f1f5f9",
    muted: "#94a3b8",
} as const;
