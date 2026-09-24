"use client";

import { useRef, useState } from "react";
import type { Input } from "../game/input";

interface PointerState {
    mode: "stick" | "look";
    startX: number;
    startY: number;
    lastX: number;
    lastY: number;
    startTime: number;
    moved: number;
    pinchStart?: number;
}

interface Props {
    input: Input | null;
    enabled: boolean;
    nearby: string | null;
    onInteract: () => void;
}

const STICK_RADIUS = 52;

/**
 * Touch layer: a floating joystick wherever the left thumb lands, drag to
 * look with the right thumb, pinch to zoom, tap an object to touch it.
 * Nothing is painted unless you are actually holding it, so the screen
 * stays clear on small devices.
 */
export default function TouchControls({ input, enabled, nearby, onInteract }: Props) {
    const surface = useRef<HTMLDivElement | null>(null);
    const pointers = useRef(new Map<number, PointerState>());
    const [stick, setStick] = useState<{ ox: number; oy: number; dx: number; dy: number } | null>(null);

    const isStickZone = (x: number, y: number) => {
        const w = window.innerWidth;
        const h = window.innerHeight;
        return x < w * 0.45 && y > h * 0.44;
    };

    const onPointerDown = (event: React.PointerEvent<HTMLDivElement>) => {
        if (!enabled || event.target !== surface.current) return;
        surface.current.setPointerCapture(event.pointerId);
        const stickMode = isStickZone(event.clientX, event.clientY) && pointers.current.size === 0;
        pointers.current.set(event.pointerId, {
            mode: stickMode ? "stick" : "look",
            startX: event.clientX,
            startY: event.clientY,
            lastX: event.clientX,
            lastY: event.clientY,
            startTime: performance.now(),
            moved: 0,
        });
        if (stickMode) setStick({ ox: event.clientX, oy: event.clientY, dx: 0, dy: 0 });
    };

    const onPointerMove = (event: React.PointerEvent<HTMLDivElement>) => {
        const state = pointers.current.get(event.pointerId);
        if (!state || !input) return;

        const dxTotal = event.clientX - state.startX;
        const dyTotal = event.clientY - state.startY;
        state.moved = Math.max(state.moved, Math.hypot(dxTotal, dyTotal));

        // pinch zoom with two fingers
        const all = Array.from(pointers.current.values()).filter((p) => p.mode === "look");
        if (all.length === 2) {
            const points = Array.from(pointers.current.entries());
            const withEvent = points.filter(([id]) => id === event.pointerId);
            if (withEvent.length) {
                const other = points.find(([id]) => id !== event.pointerId && pointers.current.get(id)?.mode === "look");
                if (other) {
                    const otherState = other[1];
                    const prev = Math.hypot(state.lastX - otherState.lastX, state.lastY - otherState.lastY);
                    const next = Math.hypot(event.clientX - otherState.lastX, event.clientY - otherState.lastY);
                    const delta = prev - next;
                    if (Math.abs(delta) > 0.5) input.addZoom(delta * 0.02);
                }
            }
        }

        if (state.mode === "stick") {
            const len = Math.hypot(dxTotal, dyTotal);
            const scale = len > STICK_RADIUS ? STICK_RADIUS / len : 1;
            const dx = dxTotal * scale;
            const dy = dyTotal * scale;
            setStick({ ox: state.startX, oy: state.startY, dx, dy });
            input.setStick(dx / STICK_RADIUS, dy / STICK_RADIUS);
        } else {
            input.addLook(event.clientX - state.lastX, event.clientY - state.lastY);
        }

        state.lastX = event.clientX;
        state.lastY = event.clientY;
    };

    const endPointer = (event: React.PointerEvent<HTMLDivElement>) => {
        const state = pointers.current.get(event.pointerId);
        if (!state) return;
        pointers.current.delete(event.pointerId);

        if (state.mode === "stick") {
            input?.releaseStick();
            setStick(null);
            return;
        }

        const quick = performance.now() - state.startTime < 320;
        if (state.moved < 12 && quick) input?.queueTap(event.clientX, event.clientY);
    };

    return (
        <>
            <div
                ref={surface}
                style={{
                    position: "absolute",
                    inset: 0,
                    zIndex: 20,
                    touchAction: "none",
                    pointerEvents: enabled ? "auto" : "none",
                }}
                onPointerDown={onPointerDown}
                onPointerMove={onPointerMove}
                onPointerUp={endPointer}
                onPointerCancel={endPointer}
            />

            {/* floating joystick — only while a thumb is down */}
            {stick && (
                <div
                    style={{
                        position: "absolute",
                        left: stick.ox,
                        top: stick.oy,
                        width: STICK_RADIUS * 2,
                        height: STICK_RADIUS * 2,
                        marginLeft: -STICK_RADIUS,
                        marginTop: -STICK_RADIUS,
                        borderRadius: 999,
                        border: "1.5px solid rgba(16,185,129,0.45)",
                        background: "rgba(4,15,36,0.35)",
                        backdropFilter: "blur(4px)",
                        zIndex: 25,
                        pointerEvents: "none",
                    }}
                >
                    <div
                        style={{
                            position: "absolute",
                            left: "50%",
                            top: "50%",
                            width: 44,
                            height: 44,
                            marginLeft: -22 + stick.dx,
                            marginTop: -22 + stick.dy,
                            borderRadius: 999,
                            background: "rgba(16,185,129,0.5)",
                            border: "1px solid rgba(203,243,227,0.7)",
                        }}
                    />
                </div>
            )}

            {/* the only persistent touch control: appears when you can touch something */}
            <div
                onPointerDown={(event) => event.stopPropagation()}
                style={{
                    position: "absolute",
                    right: 18,
                    bottom: 22,
                    zIndex: 26,
                    display: "flex",
                    flexDirection: "column",
                    alignItems: "center",
                    gap: 6,
                    pointerEvents: nearby ? "auto" : "none",
                    opacity: nearby ? 1 : 0,
                    transform: nearby ? "scale(1)" : "scale(0.85)",
                    transition: "opacity 260ms ease, transform 260ms ease",
                }}
            >
                <span
                    style={{
                        fontSize: 10,
                        letterSpacing: "0.14em",
                        textTransform: "uppercase",
                        color: "rgba(203,243,227,0.75)",
                        textShadow: "0 1px 6px rgba(4,15,36,0.9)",
                        whiteSpace: "nowrap",
                    }}
                >
                    {nearby ?? ""}
                </span>
                <button
                    aria-label="Touch the object"
                    onPointerDown={(event) => {
                        event.stopPropagation();
                        onInteract();
                    }}
                    style={{
                        width: 58,
                        height: 58,
                        borderRadius: 999,
                        background: "rgba(4,15,36,0.72)",
                        border: "1.5px solid rgba(16,185,129,0.65)",
                        backdropFilter: "blur(8px)",
                        color: "#cbf3e3",
                        fontSize: 12,
                        fontWeight: 700,
                        letterSpacing: "0.08em",
                        textTransform: "uppercase",
                        cursor: "pointer",
                        boxShadow: "0 6px 20px rgba(4,15,36,0.5)",
                    }}
                >
                    touch
                </button>
            </div>
        </>
    );
}
