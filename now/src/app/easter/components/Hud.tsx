"use client";

import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";

export interface HudProps {
    /** bumping this opens the exit confirmation (escape key) */
    exitSignal?: number;
    found: number;
    total: number;
    caption: { key: number; text: string } | null;
    hint: string | null;
    sound: boolean;
    touch: boolean;
    viewpoint: number;
    perf: "ok" | "reduced" | "poor";
    onToggleSound: () => void;
    onExit: () => void;
    onUseFallback: () => void;
    onDismissEnding: () => void;
}

const pill = (extra: React.CSSProperties = {}): React.CSSProperties => ({
    background: "rgba(4,15,36,0.72)",
    border: "1px solid rgba(16,185,129,0.35)",
    backdropFilter: "blur(8px)",
    color: "#cbf3e3",
    borderRadius: 999,
    padding: "7px 13px",
    fontSize: 12,
    fontWeight: 600,
    lineHeight: 1,
    cursor: "pointer",
    pointerEvents: "auto" as const,
    ...extra,
});

/** The whole UI layer: two round buttons, a row of dots, one line of text. */
export default function Hud(props: HudProps) {
    const [confirmExit, setConfirmExit] = useState(false);
    const bottomOffset = props.touch ? 104 : 76;

    useEffect(() => {
        if (props.exitSignal && props.exitSignal > 0) setConfirmExit(true);
    }, [props.exitSignal]);

    return (
        <div
            style={{
                position: "absolute",
                inset: 0,
                zIndex: 30,
                pointerEvents: "none",
                fontFamily: "system-ui, -apple-system, sans-serif",
            }}
        >
            {/* leave */}
            <button
                aria-label="Leave the little world"
                onClick={() => setConfirmExit(true)}
                style={{
                    position: "absolute",
                    top: 14,
                    left: 14,
                    width: 34,
                    height: 34,
                    borderRadius: 999,
                    background: "rgba(4,15,36,0.6)",
                    border: "1px solid rgba(16,185,129,0.35)",
                    color: "#cbf3e3",
                    fontSize: 15,
                    lineHeight: 1,
                    cursor: "pointer",
                    pointerEvents: "auto",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                }}
            >
                &#10005;
            </button>

            {/* sound */}
            <button
                aria-label={props.sound ? "Mute the world" : "Play the world sound"}
                onClick={props.onToggleSound}
                style={{
                    position: "absolute",
                    top: 14,
                    right: 14,
                    width: 34,
                    height: 34,
                    borderRadius: 999,
                    background: "rgba(4,15,36,0.6)",
                    border: `1px solid ${props.sound ? "rgba(16,185,129,0.6)" : "rgba(28,79,138,0.5)"}`,
                    color: props.sound ? "#7fdcb8" : "#94a3b8",
                    fontSize: 14,
                    lineHeight: 1,
                    cursor: "pointer",
                    pointerEvents: "auto",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                }}
            >
                {props.sound ? "\u266a" : "\u266a\u0338"}
            </button>

            {/* tiny discovery indicator */}
            <div
                style={{
                    position: "absolute",
                    top: 20,
                    left: "50%",
                    transform: "translateX(-50%)",
                    display: "flex",
                    gap: 7,
                }}
            >
                {Array.from({ length: props.total }).map((_, index) => (
                    <span
                        key={index}
                        style={{
                            width: 6,
                            height: 6,
                            borderRadius: 999,
                            background: index < props.found ? "#10b981" : "rgba(241,245,249,0.22)",
                            boxShadow: index < props.found ? "0 0 6px rgba(16,185,129,0.7)" : "none",
                            transition: "background 400ms ease, box-shadow 400ms ease",
                        }}
                    />
                ))}
            </div>

            {/* memory line */}
            <AnimatePresence mode="wait">
                {props.caption && (
                    <motion.div
                        key={props.caption.key}
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -8 }}
                        transition={{ duration: 0.45, ease: "easeOut" }}
                        style={{
                            position: "absolute",
                            left: "50%",
                            bottom: bottomOffset,
                            transform: "translateX(-50%)",
                            maxWidth: "min(88vw, 520px)",
                            textAlign: "center",
                            background: "rgba(4,15,36,0.66)",
                            border: "1px solid rgba(16,185,129,0.28)",
                            backdropFilter: "blur(8px)",
                            color: "#f1f5f9",
                            borderRadius: 999,
                            padding: "9px 18px",
                            fontSize: props.touch ? 13 : 14,
                            fontWeight: 500,
                            lineHeight: 1.45,
                            letterSpacing: "0.01em",
                        }}
                    >
                        {props.caption.text}
                    </motion.div>
                )}
            </AnimatePresence>

            {/* control hint (fades out on its own) */}
            <AnimatePresence>
                {props.hint && !props.caption && (
                    <motion.div
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        transition={{ duration: 0.8 }}
                        style={{
                            position: "absolute",
                            left: 0,
                            right: 0,
                            bottom: props.touch ? 104 : 34,
                            textAlign: "center",
                            fontSize: 11,
                            letterSpacing: "0.14em",
                            textTransform: "uppercase",
                            color: "rgba(203,243,227,0.55)",
                            textShadow: "0 1px 6px rgba(4,15,36,0.9)",
                        }}
                    >
                        {props.hint}
                    </motion.div>
                )}
            </AnimatePresence>

            {/* quiet ending */}
            <AnimatePresence>
                {props.viewpoint > 0 && (
                    <motion.div
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        transition={{ duration: 1.4 }}
                        style={{
                            position: "absolute",
                            inset: 0,
                            display: "flex",
                            flexDirection: "column",
                            alignItems: "center",
                            justifyContent: "center",
                            gap: 16,
                            textAlign: "center",
                            padding: "0 28px",
                        }}
                    >
                        <motion.p
                            key={`line-${props.viewpoint}`}
                            initial={{ opacity: 0, y: 6 }}
                            animate={{ opacity: props.viewpoint >= 1 ? 1 : 0, y: 0 }}
                            transition={{ duration: 1.6, delay: 0.2 }}
                            style={{
                                fontSize: "clamp(17px, 3.4vw, 24px)",
                                fontWeight: 600,
                                color: "#cbf3e3",
                                margin: 0,
                                letterSpacing: "0.06em",
                                textShadow: "0 2px 18px rgba(4,15,36,0.9)",
                            }}
                        >
                            {props.viewpoint === 1 ? "You found the quiet part." : "Thanks for wandering around."}
                        </motion.p>

                        {props.viewpoint >= 3 && (
                            <motion.div
                                initial={{ opacity: 0, y: 8 }}
                                animate={{ opacity: 1, y: 0 }}
                                transition={{ duration: 1 }}
                                style={{ display: "flex", gap: 10, marginTop: 4 }}
                            >
                                <button onClick={props.onDismissEnding} style={pill()}>
                                    keep wandering
                                </button>
                                <button
                                    onClick={props.onExit}
                                    style={pill({
                                        background: "transparent",
                                        border: "1px solid rgba(28,79,138,0.6)",
                                        color: "#94a3b8",
                                    })}
                                >
                                    back to the portfolio
                                </button>
                            </motion.div>
                        )}
                    </motion.div>
                )}
            </AnimatePresence>

            {/* exit confirmation */}
            <AnimatePresence>
                {confirmExit && (
                    <motion.div
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        transition={{ duration: 0.25 }}
                        style={{
                            position: "absolute",
                            inset: 0,
                            background: "rgba(4,15,36,0.72)",
                            backdropFilter: "blur(6px)",
                            display: "flex",
                            alignItems: "center",
                            justifyContent: "center",
                            pointerEvents: "auto",
                            zIndex: 45,
                        }}
                        onClick={() => setConfirmExit(false)}
                    >
                        <motion.div
                            initial={{ scale: 0.94, opacity: 0 }}
                            animate={{ scale: 1, opacity: 1 }}
                            transition={{ duration: 0.3 }}
                            onClick={(event) => event.stopPropagation()}
                            style={{
                                background: "rgba(8,27,58,0.95)",
                                border: "1px solid rgba(16,185,129,0.35)",
                                borderRadius: 20,
                                padding: "22px 26px",
                                display: "flex",
                                flexDirection: "column",
                                gap: 16,
                                alignItems: "center",
                                maxWidth: 300,
                            }}
                        >
                            <p style={{ margin: 0, fontSize: 14, color: "#f1f5f9", textAlign: "center" }}>
                                leave the little world?
                            </p>
                            <div style={{ display: "flex", gap: 10 }}>
                                <button onClick={() => setConfirmExit(false)} style={pill()}>
                                    stay
                                </button>
                                <button
                                    onClick={props.onExit}
                                    style={pill({
                                        background: "transparent",
                                        border: "1px solid rgba(28,79,138,0.6)",
                                        color: "#94a3b8",
                                    })}
                                >
                                    go back
                                </button>
                            </div>
                        </motion.div>
                    </motion.div>
                )}
            </AnimatePresence>

            {/* performance escape hatch — never blocks the view */}
            <AnimatePresence>
                {props.perf === "poor" && (
                    <motion.div
                        initial={{ opacity: 0, y: 8 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0 }}
                        transition={{ duration: 0.4 }}
                        style={{
                            position: "absolute",
                            left: 14,
                            bottom: 20,
                            display: "flex",
                            alignItems: "center",
                            gap: 8,
                            background: "rgba(4,15,36,0.78)",
                            border: "1px solid rgba(16,185,129,0.3)",
                            borderRadius: 999,
                            padding: "6px 7px 6px 13px",
                            fontSize: 11,
                            color: "#94a3b8",
                            pointerEvents: "auto",
                        }}
                    >
                        <span>running a bit slow</span>
                        <button onClick={props.onUseFallback} style={pill({ padding: "5px 11px", fontSize: 11 })}>
                            simple view
                        </button>
                    </motion.div>
                )}
            </AnimatePresence>
        </div>
    );
}
