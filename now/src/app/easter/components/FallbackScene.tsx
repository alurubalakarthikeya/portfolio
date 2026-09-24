"use client";

/**
 * Shown when WebGL is unavailable or the device gives up.
 * A calm pixel-quiet hill instead of a broken page — same palette,
 * zero runtime cost.
 */
export default function FallbackScene({
    onRetry,
    onExit,
}: {
    onRetry: (() => void) | null;
    onExit: () => void;
}) {
    return (
        <div
            className="easter-root"
            style={{
                position: "fixed",
                inset: 0,
                zIndex: 9999,
                background: "linear-gradient(180deg, #040f24 0%, #081b3a 55%, #061a2e 100%)",
                overflow: "hidden",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
            }}
        >
            <svg
                viewBox="0 0 400 240"
                preserveAspectRatio="xMidYMid slice"
                style={{ position: "absolute", inset: 0, width: "100%", height: "100%", opacity: 0.95 }}
                aria-hidden="true"
            >
                {/* stars */}
                {[
                    [40, 34], [92, 20], [150, 48], [210, 26], [268, 40], [322, 22], [366, 52],
                    [64, 70], [188, 66], [300, 74],
                ].map(([cx, cy], i) => (
                    <circle key={i} cx={cx} cy={cy} r={i % 3 === 0 ? 1.6 : 1} fill="#cbf3e3" opacity={0.7} />
                ))}
                {/* moon */}
                <circle cx="330" cy="52" r="16" fill="#cbf3e3" />
                <circle cx="330" cy="52" r="24" fill="#cbf3e3" opacity="0.14" />

                {/* far mountains */}
                <path d="M0 150 L60 96 L118 150 Z" fill="#0d2a45" />
                <path d="M96 150 L170 84 L246 150 Z" fill="#0d2a45" />
                <path d="M224 150 L300 100 L376 150 Z" fill="#0d2a45" />
                <path d="M300 150 L368 108 L400 138 L400 150 Z" fill="#14375a" />

                {/* near hills */}
                <path d="M0 168 Q 70 132 150 164 Q 230 194 310 160 Q 356 144 400 166 L400 240 L0 240 Z" fill="#1f6f66" />
                <path d="M0 196 Q 90 172 190 198 Q 300 226 400 194 L400 240 L0 240 Z" fill="#276b58" />

                {/* the quiet hill: one tree, one bench */}
                <g transform="translate(120 168)">
                    <rect x="-2" y="-10" width="4" height="12" fill="#6a5443" />
                    <path d="M-13 -8 L0 -30 L13 -8 Z" fill="#1f6152" />
                    <path d="M-10 -18 L0 -36 L10 -18 Z" fill="#27795f" />
                </g>
                <g transform="translate(168 184)" fill="#6a5443">
                    <rect x="-14" y="0" width="28" height="3" />
                    <rect x="-14" y="-6" width="28" height="3" />
                    <rect x="-12" y="3" width="3" height="6" />
                    <rect x="9" y="3" width="3" height="6" />
                </g>
                {/* dog */}
                <g transform="translate(196 186)" fill="#f3fbf6">
                    <rect x="0" y="0" width="16" height="7" rx="1" />
                    <rect x="14" y="-6" width="8" height="7" rx="1" />
                    <rect x="20" y="-3" width="4" height="3" />
                    <rect x="2" y="7" width="3" height="5" />
                    <rect x="12" y="7" width="3" height="5" />
                    <rect x="-4" y="-4" width="5" height="3" fill="#7fdcb8" />
                    <rect x="2" y="-2" width="3" height="3" fill="#081b3a" />
                </g>
                {/* mint path */}
                <path
                    d="M200 240 Q 206 214 214 202"
                    stroke="#7fdcb8"
                    strokeOpacity="0.35"
                    strokeWidth="6"
                    strokeDasharray="7 6"
                    fill="none"
                />
            </svg>

            <div
                style={{
                    position: "relative",
                    zIndex: 2,
                    textAlign: "center",
                    padding: "0 24px",
                    maxWidth: 460,
                    display: "flex",
                    flexDirection: "column",
                    alignItems: "center",
                    gap: 14,
                }}
            >
                <p
                    style={{
                        fontSize: 11,
                        letterSpacing: "0.32em",
                        textTransform: "uppercase",
                        color: "#7fdcb8",
                        margin: 0,
                    }}
                >
                    the quiet part
                </p>
                <h1
                    style={{
                        fontSize: "clamp(26px, 6vw, 40px)",
                        fontWeight: 700,
                        color: "#f1f5f9",
                        lineHeight: 1.15,
                        margin: 0,
                    }}
                >
                    the little world is resting here
                </h1>
                <p style={{ fontSize: 14, lineHeight: 1.7, color: "#94a3b8", margin: 0 }}>
                    This device can&apos;t run the 3D hill right now, so you get the view from the top instead.
                    Everything else on the portfolio works exactly as usual.
                </p>

                <div style={{ display: "flex", gap: 10, flexWrap: "wrap", justifyContent: "center", marginTop: 6 }}>
                    {onRetry && (
                        <button
                            onClick={onRetry}
                            style={{
                                padding: "10px 20px",
                                borderRadius: 999,
                                background: "rgba(16,185,129,0.14)",
                                border: "1px solid rgba(16,185,129,0.45)",
                                color: "#cbf3e3",
                                fontSize: 13,
                                fontWeight: 600,
                                cursor: "pointer",
                            }}
                        >
                            try the 3D world again
                        </button>
                    )}
                    <button
                        onClick={onExit}
                        style={{
                            padding: "10px 20px",
                            borderRadius: 999,
                            background: "transparent",
                            border: "1px solid rgba(28,79,138,0.5)",
                            color: "#94a3b8",
                            fontSize: 13,
                            fontWeight: 600,
                            cursor: "pointer",
                        }}
                    >
                        back to the portfolio
                    </button>
                </div>
            </div>
        </div>
    );
}
