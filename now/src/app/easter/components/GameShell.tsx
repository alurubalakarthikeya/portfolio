"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { WorldEngine } from "../game/engine";
import { currentViewport, detectQuality, isTouchDevice } from "../game/capabilities";
import { MEMORY_TOTAL } from "../game/memories";
import { qualitySettings } from "../game/types";
import type { MemoryId } from "../game/types";
import { ambience } from "../utils/audio";
import Hud from "./Hud";
import TouchControls from "./TouchControls";

const SOUND_KEY = "easter-world-sound";

/**
 * The whole game lives behind this shell: canvas + engine + a HUD that is
 * almost invisible. The engine owns everything that runs per frame, React
 * only reacts to rare events (a discovery, a caption, the ending).
 */
export default function GameShell({
    onExit,
    onFallback,
}: {
    onExit: () => void;
    onFallback: () => void;
}) {
    const hostRef = useRef<HTMLDivElement | null>(null);
    const canvasRef = useRef<HTMLCanvasElement | null>(null);
    const engineRef = useRef<WorldEngine | null>(null);
    const captionTimer = useRef<number | null>(null);
    const hintTimer = useRef<number | null>(null);
    const flashTimer = useRef<number | null>(null);
    const captionKey = useRef(0);
    const fallbackRef = useRef(onFallback);

    const [engine, setEngine] = useState<WorldEngine | null>(null);
    const [started, setStarted] = useState(false);
    const [touch, setTouch] = useState(false);
    const [found, setFound] = useState<MemoryId[]>([]);
    const [caption, setCaption] = useState<{ key: number; text: string } | null>(null);
    const [hint, setHint] = useState<string | null>(null);
    const [nearby, setNearby] = useState<string | null>(null);
    const [sound, setSound] = useState(false);
    const [perf, setPerf] = useState<"ok" | "reduced" | "poor">("ok");
    const [flash, setFlash] = useState(false);
    const [viewpoint, setViewpoint] = useState(0);
    const [exitSignal, setExitSignal] = useState(0);

    useEffect(() => {
        fallbackRef.current = onFallback;
    }, [onFallback]);

    const showCaption = useCallback((text: string) => {
        if (captionTimer.current) window.clearTimeout(captionTimer.current);
        captionKey.current += 1;
        setCaption({ key: captionKey.current, text });
        captionTimer.current = window.setTimeout(() => setCaption(null), 5400);
    }, []);

    const toggleSound = useCallback(() => {
        setSound((previous) => {
            const next = !previous;
            ambience.setEnabled(next);
            try {
                localStorage.setItem(SOUND_KEY, String(next));
            } catch {
                /* private mode */
            }
            return next;
        });
    }, []);

    /* ---------------- engine lifecycle ---------------- */
    useEffect(() => {
        const canvas = canvasRef.current;
        const host = hostRef.current;
        if (!canvas || !host) return;

        const coarse = isTouchDevice();
        setTouch(coarse);

        let instance: WorldEngine | null = null;
        try {
            instance = new WorldEngine({
                canvas,
                host,
                quality: qualitySettings(detectQuality()),
                viewportMode: currentViewport(),
                touch: coarse,
                events: {
                    onDiscovery: (id, count, total, text) => {
                        setFound((previous) => (previous.includes(id) ? previous : [...previous, id]));
                        showCaption(text);
                        ambience.chime(id === "dog" ? "dog" : "memory");
                        if (count === total) window.setTimeout(() => ambience.chime("open"), 1100);
                    },
                    onNearby: (label) => setNearby(label),
                    onFlash: () => {
                        setFlash(true);
                        if (flashTimer.current) window.clearTimeout(flashTimer.current);
                        flashTimer.current = window.setTimeout(() => setFlash(false), 700);
                    },
                    onViewpoint: () => {
                        window.setTimeout(() => setViewpoint(1), 1400);
                        window.setTimeout(() => setViewpoint(2), 6200);
                        window.setTimeout(() => setViewpoint(3), 10800);
                    },
                    onPerf: (level) => setPerf((previous) => (previous === "poor" ? previous : level)),
                    onStep: () => ambience.step(),
                    onToggleSound: () => toggleSound(),
                    onEscape: () => setExitSignal((value) => value + 1),
                    onReady: () => {},
                    onFatal: () => fallbackRef.current(),
                },
            });
            instance.start();
        } catch {
            fallbackRef.current();
            return;
        }

        engineRef.current = instance;
        setEngine(instance);

        const onResize = () => {
            const mode = currentViewport();
            instance?.resize();
            instance?.setViewportMode(mode);
        };
        window.addEventListener("resize", onResize);
        window.addEventListener("orientationchange", onResize);

        return () => {
            window.removeEventListener("resize", onResize);
            window.removeEventListener("orientationchange", onResize);
            instance?.dispose();
            engineRef.current = null;
            setEngine(null);
            if (captionTimer.current) window.clearTimeout(captionTimer.current);
            if (hintTimer.current) window.clearTimeout(hintTimer.current);
            if (flashTimer.current) window.clearTimeout(flashTimer.current);
            ambience.dispose();
        };
    }, [showCaption, toggleSound]);

    /* ---------------- begin ---------------- */
    const begin = useCallback(() => {
        setStarted((already) => {
            if (already) return already;
            engineRef.current?.setCinematic(false);
            ambience.start();
            let wantSound = false;
            try {
                wantSound = localStorage.getItem(SOUND_KEY) === "true";
            } catch {
                wantSound = false;
            }
            if (wantSound) {
                ambience.setEnabled(true);
                setSound(true);
            }
            setHint(
                isTouchDevice()
                    ? "left thumb to walk · drag to look · tap the glowing things"
                    : "w a s d to walk · drag to look · press e to touch things"
            );
            if (hintTimer.current) window.clearTimeout(hintTimer.current);
            hintTimer.current = window.setTimeout(() => setHint(null), 11000);
            return true;
        });
    }, []);

    return (
        <div
            ref={hostRef}
            className="easter-root"
            style={{
                position: "fixed",
                inset: 0,
                zIndex: 9999,
                background: "#040f24",
                overflow: "hidden",
                touchAction: "none",
            }}
        >
            <canvas
                ref={canvasRef}
                style={{ position: "absolute", inset: 0, width: "100%", height: "100%", display: "block" }}
            />

            {touch && engine && (
                <TouchControls
                    input={engine.input}
                    enabled={started && viewpoint < 3}
                    nearby={nearby}
                    onInteract={() => engineRef.current?.interact()}
                />
            )}

            {started && (
                <Hud
                    exitSignal={exitSignal}
                    found={found.length}
                    total={MEMORY_TOTAL}
                    caption={caption}
                    hint={hint}
                    sound={sound}
                    touch={touch}
                    viewpoint={viewpoint}
                    perf={perf}
                    onToggleSound={toggleSound}
                    onExit={onExit}
                    onUseFallback={() => fallbackRef.current()}
                    onDismissEnding={() => setViewpoint(0)}
                />
            )}

            {/* the camera memory flashes the frame, softly */}
            <div
                style={{
                    position: "absolute",
                    inset: 0,
                    zIndex: 28,
                    background: "#f6fffb",
                    opacity: flash ? 0.5 : 0,
                    pointerEvents: "none",
                    transition: "opacity 640ms ease-out",
                }}
            />

            {/* intro */}
            {!started && (
                <div
                    onClick={begin}
                    style={{
                        position: "absolute",
                        inset: 0,
                        zIndex: 40,
                        display: "flex",
                        flexDirection: "column",
                        alignItems: "center",
                        justifyContent: "center",
                        gap: 14,
                        textAlign: "center",
                        padding: "0 26px",
                        cursor: "pointer",
                        background:
                            "linear-gradient(180deg, rgba(4,15,36,0.42) 0%, rgba(4,15,36,0.30) 45%, rgba(4,15,36,0.78) 100%)",
                        fontFamily: "system-ui, -apple-system, sans-serif",
                    }}
                >
                    <p
                        style={{
                            fontSize: 10,
                            letterSpacing: "0.42em",
                            textTransform: "uppercase",
                            color: "rgba(127,220,184,0.85)",
                            margin: 0,
                        }}
                    >
                        you found a hidden page
                    </p>
                    <h1
                        style={{
                            fontSize: "clamp(28px, 7vw, 46px)",
                            fontWeight: 700,
                            color: "#f1f5f9",
                            margin: 0,
                            letterSpacing: "0.02em",
                            lineHeight: 1.1,
                        }}
                    >
                        a tiny world
                    </h1>
                    <p
                        style={{
                            fontSize: 14,
                            color: "rgba(148,163,184,0.95)",
                            maxWidth: 360,
                            margin: 0,
                            lineHeight: 1.7,
                        }}
                    >
                        mint hills, one quiet dog, and a few things I kept around.
                        <br />
                        two minutes to wander, if you like.
                    </p>

                    <button
                        onClick={(event) => {
                            event.stopPropagation();
                            begin();
                        }}
                        style={{
                            marginTop: 8,
                            padding: "12px 30px",
                            borderRadius: 999,
                            background: "rgba(16,185,129,0.16)",
                            border: "1.5px solid rgba(16,185,129,0.6)",
                            color: "#cbf3e3",
                            fontSize: 14,
                            fontWeight: 700,
                            letterSpacing: "0.1em",
                            textTransform: "uppercase",
                            cursor: "pointer",
                        }}
                    >
                        step inside
                    </button>

                    <p
                        style={{
                            marginTop: 10,
                            fontSize: 11,
                            letterSpacing: "0.16em",
                            textTransform: "uppercase",
                            color: "rgba(148,163,184,0.55)",
                            margin: "14px 0 0",
                        }}
                    >
                        {isTouchDevice() ? "left thumb to walk · drag to look" : "w a s d to walk · drag to look · e to touch"}
                    </p>

                    <button
                        onClick={(event) => {
                            event.stopPropagation();
                            onExit();
                        }}
                        style={{
                            marginTop: 6,
                            background: "transparent",
                            border: "none",
                            color: "rgba(148,163,184,0.65)",
                            fontSize: 12,
                            cursor: "pointer",
                            textDecoration: "underline",
                            textUnderlineOffset: 4,
                        }}
                    >
                        back to the portfolio
                    </button>
                </div>
            )}
        </div>
    );
}
