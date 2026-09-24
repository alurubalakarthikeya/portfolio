"use client";

import { useState, useEffect } from "react";
import Image from "next/image";
import { usePathname } from "next/navigation";
import pixelMe from "../assets/imgs/pixel_me.png";
import { AnimatePresence, motion } from "framer-motion";

/* ------------------------------------------------------------------ *
 * Frequency rules (deliberately quiet):
 *  - never on the /easter world (it uses in-world feedback instead)
 *  - at most one message every 90s, across the whole session
 *  - at most a handful per session, and a message is never repeated
 *  - one soft chime per browser session, quieter than before
 * ------------------------------------------------------------------ */
const MIN_GAP_MS = 90_000;
const MAX_PER_SESSION = 4;
const FIRST_DELAY_MS = 3_200;
const SHOW_MS = 4_200;
const SEEN_KEY = "notification-seen-v1";
const LAST_KEY = "notification-last-shown";
const COUNT_KEY = "notification-session-count";
const CHIME_KEY = "notification-chime-shown";

const pageMessages: Record<string, string[]> = {
    "/": [
        "Hello, Welcome !!",
        "Toggle the theme",
        "There's a secret page, can you find it?",
    ],
    "/about": [
        "Check out my GitHub stats below",
        "My experience section has details",
        "Scroll down for education info",
    ],
    "/work": [
        "Click any card for full details",
        "Each project has its own page",
        "Easter is waiting for you",
    ],
    "/contact": [
        "Drop me a message anytime",
        "Connect with me on socials",
    ],
};

const projectMessages = [
    "Scroll down for the tech stack",
    "Check out the project telemetry",
    "Hit Launch to try it live",
];

function readSeen(): Set<string> {
    try {
        return new Set<string>(JSON.parse(localStorage.getItem(SEEN_KEY) ?? "[]"));
    } catch {
        return new Set();
    }
}

function storeSeen(seen: Set<string>) {
    try {
        localStorage.setItem(SEEN_KEY, JSON.stringify(Array.from(seen)));
    } catch {
        /* private mode */
    }
}

function sessionNumber(key: string) {
    try {
        return Number(sessionStorage.getItem(key) ?? "0");
    } catch {
        return 0;
    }
}

function sessionSet(key: string, value: string) {
    try {
        sessionStorage.setItem(key, value);
    } catch {
        /* private mode */
    }
}

export default function NotificationBubble() {
    const [show, setShow] = useState(false);
    const [message, setMessage] = useState("");
    const pathname = usePathname();

    useEffect(() => {
        if (typeof window === "undefined") return;

        // the easter world handles its own feedback: no toasts, ever
        if (pathname.startsWith("/easter") || document.body.classList.contains("game-active")) {
            setShow(false);
            return;
        }

        setShow(false);

        const now = Date.now();
        const last = sessionNumber(LAST_KEY);
        const count = sessionNumber(COUNT_KEY);
        if (count >= MAX_PER_SESSION) return;
        if (last > 0 && now - last < MIN_GAP_MS) return;

        const seen = readSeen();
        const msgs = pathname.startsWith("/project/") ? projectMessages : pageMessages[pathname] || [];
        const unseen = msgs.filter((m) => !seen.has(m));
        if (unseen.length === 0) return;

        const pick = unseen[Math.floor(Math.random() * unseen.length)];
        const timerId = window.setTimeout(() => {
            setMessage(pick);
            setShow(true);
            sessionSet(LAST_KEY, String(Date.now()));
            sessionSet(COUNT_KEY, String(count + 1));
            const nextSeen = readSeen();
            nextSeen.add(pick);
            storeSeen(nextSeen);

            // one quiet chime per session only
            if (!sessionStorage.getItem(CHIME_KEY)) {
                sessionSet(CHIME_KEY, "1");
                const audio = new Audio("/music/notification-sound.mp3");
                audio.volume = 0.16;
                audio.play().catch(() => {});
            }

            window.setTimeout(() => setShow(false), SHOW_MS);
        }, FIRST_DELAY_MS);

        return () => window.clearTimeout(timerId);
    }, [pathname]);

    return (
        <AnimatePresence>
            {show && (
                <motion.div
                    initial={{ opacity: 0, y: 30, scale: 0.9 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: 20, scale: 0.9, filter: "blur(4px)" }}
                    transition={{ type: "spring", stiffness: 300, damping: 25 }}
                    className="fixed bottom-32 md:bottom-16 right-4 md:right-8 z-[999] flex items-center gap-2.5 bg-[var(--site-card-bg)] border border-[var(--site-border)] backdrop-blur-xl px-3.5 py-2 rounded-full shadow-[0_8px_24px_rgba(0,0,0,0.15)] cursor-pointer"
                    onClick={() => setShow(false)}
                >
                    <div className="relative w-7 h-7 rounded-full border border-[var(--site-border)] overflow-hidden bg-[var(--site-card-bg-strong)] shrink-0">
                        <Image
                            src={pixelMe}
                            alt="Me"
                            fill
                            className="object-cover"
                            sizes="28px"
                        />
                    </div>
                    <p className="text-xs font-semibold text-[var(--text-heading)] tracking-wide pr-1">
                        {message}
                    </p>
                </motion.div>
            )}
        </AnimatePresence>
    );
}
