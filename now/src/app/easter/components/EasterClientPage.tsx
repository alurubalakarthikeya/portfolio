"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { webglSupported } from "../game/capabilities";
import FallbackScene from "./FallbackScene";
import type GameShell from "./GameShell";

type Phase = "checking" | "game" | "fallback";

export function EasterClientPage() {
    const router = useRouter();
    const [phase, setPhase] = useState<Phase>("checking");
    const [Shell, setShell] = useState<typeof GameShell | null>(null);
    const shellRef = useRef<typeof GameShell | null>(null);

    // Lock the page chrome while the world is open (also hides the global
    // notification bubble — the game never interrupts you with toasts).
    useEffect(() => {
        document.body.classList.add("game-active");
        return () => {
            document.body.classList.remove("game-active");
        };
    }, []);

    const load = useCallback(async () => {
        setPhase("checking");
        if (!webglSupported()) {
            setPhase("fallback");
            return;
        }
        try {
            if (!shellRef.current) {
                const module = await import("./GameShell");
                shellRef.current = module.default;
            }
            setShell(() => shellRef.current);
            setPhase("game");
        } catch {
            setPhase("fallback");
        }
    }, []);

    useEffect(() => {
        load();
    }, [load]);

    const exit = useCallback(() => {
        document.body.classList.remove("game-active");
        router.push("/");
    }, [router]);

    if (phase === "game" && Shell) {
        return <Shell onExit={exit} onFallback={() => setPhase("fallback")} />;
    }

    if (phase === "fallback") {
        return <FallbackScene onRetry={Shell ? load : null} onExit={exit} />;
    }

    return (
        <div
            style={{
                position: "fixed",
                inset: 0,
                zIndex: 9999,
                background: "linear-gradient(180deg, #040f24 0%, #081b3a 60%, #040f24 100%)",
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                justifyContent: "center",
                gap: 16,
                fontFamily: "system-ui, -apple-system, sans-serif",
            }}
        >
            <span
                style={{
                    width: 10,
                    height: 10,
                    borderRadius: 999,
                    background: "#10b981",
                    boxShadow: "0 0 16px rgba(16,185,129,0.9)",
                    animation: "easterPulse 1.4s ease-in-out infinite",
                }}
            />
            <p
                style={{
                    fontSize: 11,
                    letterSpacing: "0.34em",
                    textTransform: "uppercase",
                    color: "rgba(148,163,184,0.75)",
                    margin: 0,
                }}
            >
                warming up the hills
            </p>
            <style>{`@keyframes easterPulse{0%,100%{transform:scale(1);opacity:.55}50%{transform:scale(1.5);opacity:1}}`}</style>
        </div>
    );
}
