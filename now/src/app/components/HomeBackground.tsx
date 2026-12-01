"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import bgImage from "../assets/imgs/bg.png";
import bgNoBgImage from "../assets/imgs/desk-bg.png";
import { useTheme } from "./ThemeProvider";

type HomeBackgroundProps = {
  quality?: "default" | "lite";
};

export default function HomeBackground({ quality = "default" }: HomeBackgroundProps) {
  const { theme, toggleTheme } = useTheme();
  const themeRef = useRef(theme);
  themeRef.current = theme;
  const toggleRef = useRef(toggleTheme);
  toggleRef.current = toggleTheme;
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const pointerRef = useRef({ x: -1000, y: -1000 });
  const lastActiveRef = useRef(0);
  const [transitionProgress, setTransitionProgress] = useState(0);
  const transitionRef = useRef(0);

  // Detect theme changes and trigger pixel transition
  useEffect(() => {
    transitionRef.current = 0;
    setTransitionProgress(0);

    const duration = 2000; // 2 seconds for full transition
    const startTime = performance.now();

    const animateTransition = (now: number) => {
      const elapsed = now - startTime;
      const progress = Math.min(elapsed / duration, 1);
      transitionRef.current = progress;
      setTransitionProgress(progress);

      if (progress < 1) {
        requestAnimationFrame(animateTransition);
      }
    };

    requestAnimationFrame(animateTransition);
  }, [theme]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    // Transparent context: an unpainted or just-cleared canvas stays invisible
    // instead of showing up as an opaque black block over the mint background.
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const rootStyles = () => getComputedStyle(document.documentElement);

    let animationFrameId = 0;
    let width = 0;
    let height = 0;
    let pixelRatio = 0;

    const pixelSize = quality === "lite" ? 22 : (window.innerWidth < 768 ? 12 : 19);
    const targetFps = quality === "lite" ? 24 : 35;
    const targetFrameMs = 1000 / targetFps;

    // Size the backing store from the canvas' own laid-out box (not the window)
    // so the grid always covers the exact area it is displayed in, including
    // fractional device-pixel ratios and panel/window resizes.
    const handleResize = () => {
      const rect = canvas.getBoundingClientRect();
      const newWidth = Math.max(1, Math.round(rect.width || window.innerWidth));
      const newHeight = Math.max(1, Math.round(rect.height || window.innerHeight));
      const dpr = window.devicePixelRatio || 1;

      if (width === newWidth && height === newHeight && pixelRatio === dpr) {
        return;
      }

      width = newWidth;
      height = newHeight;
      pixelRatio = dpr;

      // Scale with devicePixelRatio for sharpness
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    handleResize();
    window.addEventListener("resize", handleResize, { passive: true });
    const resizeObserver = new ResizeObserver(handleResize);
    resizeObserver.observe(canvas.parentElement ?? canvas);

    const handleMouseMove = (e: MouseEvent) => {
      pointerRef.current.x = e.clientX;
      pointerRef.current.y = e.clientY;
      lastActiveRef.current = performance.now();
    };

    const handleMouseLeave = () => {
      pointerRef.current.x = -1000;
      pointerRef.current.y = -1000;
    };

    window.addEventListener("mousemove", handleMouseMove, { passive: true });
    document.addEventListener("mouseleave", handleMouseLeave, { passive: true });

    // Pre-initialize cell static parameters to avoid allocations inside loop
    let cols = Math.ceil(width / pixelSize) + 1;
    let rows = Math.ceil(height / pixelSize) + 1;
    let totalCells = cols * rows;

    // Simple pseudo-random helper
    const seededNoise = (n: number) => {
      const x = Math.sin(n * 12.9898 + 78.233) * 43758.5453;
      return x - Math.floor(x);
    };

    // Build grid characteristics
    let cellParams = Array.from({ length: totalCells }, (_, i) => {
      const col = i % cols;
      const row = Math.floor(i / cols);
      const xRatio = cols > 1 ? col / (cols - 1) : 0.5;
      const yRatio = rows > 1 ? row / (rows - 1) : 0.5;

      const sideDensity = Math.pow(Math.abs(xRatio - 0.5) * 2, 1.45);
      const centerLift = Math.exp(-Math.pow((xRatio - 0.5) / 0.18, 2));
      const verticalDepth = yRatio * 0.08;
      const r = seededNoise(i * 3 + 7) * 0.2 - 0.1;

      const lowOpacity = Math.max(0.02, Math.min(0.12, 0.06 + sideDensity * 0.03 - centerLift * 0.02 + verticalDepth * 0.05 + r));
      const highOpacity = Math.min(0.24, lowOpacity + (0.04 + seededNoise(i * 11 + 29) * 0.06));
      const speed = 0.0004 + seededNoise(i * 17 + 3) * 0.0006;
      const phase = seededNoise(i * 23 + 19) * Math.PI * 2;

      return {
        col,
        row,
        cx: col * pixelSize + pixelSize / 2,
        cy: row * pixelSize + pixelSize / 2,
        lowOpacity,
        highOpacity,
        speed,
        phase
      };
    });

    // Re-verify params on size changes
    let lastCheckedWidth = width;
    let lastCheckedHeight = height;

    const verifyParams = () => {
      if (width !== lastCheckedWidth || height !== lastCheckedHeight) {
        cols = Math.ceil(width / pixelSize) + 1;
        rows = Math.ceil(height / pixelSize) + 1;
        totalCells = cols * rows;
        cellParams = Array.from({ length: totalCells }, (_, i) => {
          const col = i % cols;
          const row = Math.floor(i / cols);
          const xRatio = cols > 1 ? col / (cols - 1) : 0.5;
          const yRatio = rows > 1 ? row / (rows - 1) : 0.5;

          const sideDensity = Math.pow(Math.abs(xRatio - 0.5) * 2, 1.45);
          const centerLift = Math.exp(-Math.pow((xRatio - 0.5) / 0.18, 2));
          const verticalDepth = yRatio * 0.08;
          const r = seededNoise(i * 3 + 7) * 0.2 - 0.1;

          const lowOpacity = Math.max(0.02, Math.min(0.12, 0.06 + sideDensity * 0.03 - centerLift * 0.02 + verticalDepth * 0.05 + r));
          const highOpacity = Math.min(0.24, lowOpacity + (0.04 + seededNoise(i * 11 + 29) * 0.06));
          const speed = 0.0004 + seededNoise(i * 17 + 3) * 0.0006;
          const phase = seededNoise(i * 23 + 19) * Math.PI * 2;

          return {
            col,
            row,
            cx: col * pixelSize + pixelSize / 2,
            cy: row * pixelSize + pixelSize / 2,
            lowOpacity,
            highOpacity,
            speed,
            phase
          };
        });
        lastCheckedWidth = width;
        lastCheckedHeight = height;
      }
    };

    let prevTime = performance.now();
    let lastPaintTime = 0;

    // Drifting ball for ambient motion
    const ballPos = { x: width * 0.5, y: height * 0.48 };
    const ballTarget = { x: width * 0.5, y: height * 0.48 };

    const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    const render = (now: number) => {
      animationFrameId = requestAnimationFrame(render);

      if (document.visibilityState === "hidden") {
        return;
      }

      // Re-check the box every painted frame as well: resize events can be
      // missed (panel/layout resizes), and a backing store that is out of sync
      // would leave part of the background unpainted.
      handleResize();

      const elapsed = now - lastPaintTime;
      if (elapsed < targetFrameMs) {
        return;
      }

      lastPaintTime = now - (elapsed % targetFrameMs);
      const dt = Math.min(33, now - prevTime);
      prevTime = now;

      verifyParams();

      const styles = rootStyles();
      const canvasFill = styles.getPropertyValue("--site-canvas-fill").trim() || "#081b3a";
      const pixelFill = styles.getPropertyValue("--site-accent").trim() || "#10b981";
      const gridFill = styles.getPropertyValue("--site-canvas-grid").trim() || "rgba(4, 15, 36, 0.28)";

      // Theme-aware canvas background
      ctx.fillStyle = canvasFill;
      ctx.fillRect(0, 0, width, height);

      // Determine glow source: cursor or drifting wave
      const isPointerActive = pointerRef.current.x !== -1000 && (now - lastActiveRef.current < 4000);
      const ballRadius = quality === "lite" ? pixelSize * 8 : pixelSize * 10;

      if (isPointerActive && !prefersReducedMotion) {
        ballPos.x += (pointerRef.current.x - ballPos.x) * Math.min(1, dt * 0.024);
        ballPos.y += (pointerRef.current.y - ballPos.y) * Math.min(1, dt * 0.024);
      } else if (!prefersReducedMotion) {
        // Drift in waves
        const xWave = Math.sin(now * 0.0003);
        const yWave = Math.sin(now * 0.00045 + 1.2);
        ballTarget.x = width * 0.5 + xWave * (width * 0.28);
        ballTarget.y = height * 0.48 + yWave * (height * 0.22);

        ballPos.x += (ballTarget.x - ballPos.x) * Math.min(1, dt * 0.014);
        ballPos.y += (ballTarget.y - ballPos.y) * Math.min(1, dt * 0.014);
      }

      // Draw grid
      const len = cellParams.length;
      for (let i = 0; i < len; i++) {
        const cell = cellParams[i];

        // Pixel-by-pixel transition effect
        const pixelThreshold = (i / len) * 100;
        const shouldTransition = transitionRef.current * 100 >= pixelThreshold;

        // Flicker effect
        let opacity = cell.lowOpacity;
        if (!prefersReducedMotion) {
          const sine = Math.sin(now * cell.speed + cell.phase);
          opacity = cell.lowOpacity + ((sine + 1) / 2) * (cell.highOpacity - cell.lowOpacity);
        }

        // Glow influence
        if (!prefersReducedMotion) {
          const dx = cell.cx - ballPos.x;
          const dy = cell.cy - ballPos.y;
          const dist = Math.hypot(dx, dy);
          if (dist < ballRadius) {
            const ratio = 1 - dist / ballRadius;
            opacity = Math.min(0.78, opacity + ratio * 0.46);
          }
        }

        // Theme-aware teal pixel cells with transition
        ctx.fillStyle = pixelFill;
        ctx.globalAlpha = opacity;

        if (ctx.globalAlpha > 0) {
          ctx.fillRect(cell.col * pixelSize + 1, cell.row * pixelSize + 1, pixelSize - 1, pixelSize - 1);
        }
        ctx.globalAlpha = 1;

        // Draw grid lines using the current theme separator color
        ctx.fillStyle = gridFill;
        ctx.fillRect(cell.col * pixelSize, cell.row * pixelSize, pixelSize, 1);
        ctx.fillRect(cell.col * pixelSize, cell.row * pixelSize, 1, pixelSize);
      }
    };

    render(performance.now());

    return () => {
      cancelAnimationFrame(animationFrameId);
      resizeObserver.disconnect();
      window.removeEventListener("resize", handleResize);
      window.removeEventListener("mousemove", handleMouseMove);
      document.removeEventListener("mouseleave", handleMouseLeave);
    };
  }, [quality]);

  return (
    <div className="home-pixel-field absolute inset-0 overflow-hidden" aria-hidden="true">
      {/* Pixel canvas: the mint grid that owns the page background */}
      <canvas ref={canvasRef} className="absolute inset-0 z-10 block w-full h-full opacity-60 border-none outline-none pointer-events-none" />
      {/* Single mountain illustration (desk-bg), layered above the grid and
          masked so its cut-off base fades into the background instead of
          showing a hard image edge. The wrapper carries the image's own aspect
          ratio, so the mask lines up with the artwork itself. */}
      <div className="pointer-events-none absolute inset-0 z-20">
        {/* Mobile: anchored lower so the hero copy stays readable */}
        <div
          className="md:hidden absolute right-0 top-[48%] w-[100%]"
          style={{
            aspectRatio: "1536 / 946",
            maskImage: "linear-gradient(to bottom, #000 88%, rgba(0,0,0,0.5) 94%, rgba(0,0,0,0.06) 100%)",
            WebkitMaskImage: "linear-gradient(to bottom, #000 88%, rgba(0,0,0,0.5) 94%, rgba(0,0,0,0.06) 100%)",
          }}
        >
          <Image
            src={bgNoBgImage}
            alt=""
            fill
            className="object-contain object-right-top opacity-[0.45]"
            priority
            sizes="100vw"
          />
        </div>
        {/* Desktop: peak sits high on the right, slopes fade behind the statistics */}
        <div
          className="hidden md:block absolute right-0 top-[12%] w-[55%]"
          style={{
            aspectRatio: "1536 / 946",
            maskImage: "linear-gradient(to bottom, #000 88%, rgba(0,0,0,0.5) 94%, rgba(0,0,0,0.06) 100%)",
            WebkitMaskImage: "linear-gradient(to bottom, #000 88%, rgba(0,0,0,0.5) 94%, rgba(0,0,0,0.06) 100%)",
          }}
        >
          <Image
            src={bgNoBgImage}
            alt=""
            fill
            className="object-contain object-right-top opacity-[0.5]"
            priority
            sizes="(min-width: 768px) 55vw, 100vw"
          />
        </div>
      </div>
      {/* Glass overlay for premium effect */}
      <div className="absolute inset-0 z-5 bg-white/5" />
    </div>
  );
}
