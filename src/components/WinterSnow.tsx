"use client";

import React, { useEffect, useRef } from "react";

export type WinterThemeId = "berry" | "rose" | "twilight" | "blush" | "midnight";

interface WinterSnowProps {
  theme?: WinterThemeId;
}

interface Flake {
  x: number;
  y: number;
  size: number;
  speedY: number;
  speedX: number;
  swayPhase: number;
  swayAmp: number;
  swaySpeed: number;
  opacity: number;
  rot: number;
  rotSpeed: number;
  crystal: boolean;
  tintIdx: number;
}

interface SpriteSpec {
  rgb: string;
  outline?: string;
}

const SNOW_PALETTES: Record<WinterThemeId, SpriteSpec[]> = {
  berry: [
    { rgb: "255, 252, 255" },
    { rgb: "255, 232, 243" },
    { rgb: "218, 238, 255" },
  ],
  rose: [
    { rgb: "255, 253, 255" },
    { rgb: "255, 236, 245" },
    { rgb: "222, 240, 255" },
  ],
  twilight: [
    { rgb: "255, 252, 255", outline: "rgba(110, 32, 66, 0.28)" },
    { rgb: "210, 234, 255", outline: "rgba(70, 108, 152, 0.24)" },
    { rgb: "255, 118, 156", outline: "rgba(255, 255, 255, 0.65)" },
  ],
  blush: [
    { rgb: "120, 178, 238", outline: "rgba(255, 255, 255, 0.85)" },
    { rgb: "255, 92, 138", outline: "rgba(255, 255, 255, 0.72)" },
    { rgb: "255, 252, 255", outline: "rgba(138, 62, 96, 0.34)" },
  ],
  midnight: [
    { rgb: "255, 252, 255" },
    { rgb: "255, 232, 241" },
    { rgb: "214, 236, 255" },
  ],
};

function buildDotSprite(spec: SpriteSpec): HTMLCanvasElement {
  const c = document.createElement("canvas");
  c.width = 24;
  c.height = 24;
  const ctx = c.getContext("2d");
  if (!ctx) return c;
  if (spec.outline) {
    ctx.beginPath();
    ctx.arc(12, 12, 6.2, 0, Math.PI * 2);
    ctx.fillStyle = spec.outline;
    ctx.fill();
  }
  const g = ctx.createRadialGradient(12, 12, 1, 12, 12, 10.5);
  g.addColorStop(0, `rgba(${spec.rgb}, 1)`);
  g.addColorStop(0.5, `rgba(${spec.rgb}, 0.78)`);
  g.addColorStop(1, `rgba(${spec.rgb}, 0)`);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 24, 24);
  return c;
}

function buildCrystalSprite(spec: SpriteSpec): HTMLCanvasElement {
  const c = document.createElement("canvas");
  c.width = 36;
  c.height = 36;
  const ctx = c.getContext("2d");
  if (!ctx) return c;
  ctx.translate(18, 18);
  const drawArms = (stroke: string, lw: number) => {
    ctx.strokeStyle = stroke;
    ctx.lineWidth = lw;
    ctx.lineCap = "round";
    const r = 13;
    for (let i = 0; i < 6; i++) {
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(0, -r);
      ctx.moveTo(0, -r * 0.55);
      ctx.lineTo(-r * 0.28, -r * 0.8);
      ctx.moveTo(0, -r * 0.55);
      ctx.lineTo(r * 0.28, -r * 0.8);
      ctx.stroke();
      ctx.rotate(Math.PI / 3);
    }
  };
  if (spec.outline) {
    drawArms(spec.outline, 3.0);
  }
  drawArms(`rgba(${spec.rgb}, 0.96)`, 1.65);
  ctx.fillStyle = `rgba(${spec.rgb}, 0.96)`;
  ctx.beginPath();
  ctx.arc(0, 0, 1.9, 0, Math.PI * 2);
  ctx.fill();
  return c;
}

/**
 * Lag-free sprite-cached canvas snowfall tuned per theme palette.
 * Caps DPR to 1 on mobile (<=1.25 desktop), pauses when tab is hidden,
 * paces cleanly at <=60fps, and respects prefers-reduced-motion.
 */
export function WinterSnow({ theme = "berry" }: WinterSnowProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    if (typeof window === "undefined") return;
    if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return;

    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d", { alpha: true });
    if (!ctx) return;

    let width = window.innerWidth;
    let height = window.innerHeight;
    let isMobile = width < 640;
    let dpr = 1;

    const setSize = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      isMobile = width < 640;
      dpr = isMobile ? 1 : Math.min(window.devicePixelRatio || 1, 1.25);
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    setSize();

    const palette = SNOW_PALETTES[theme] || SNOW_PALETTES.berry;
    const dotSprites = palette.map(buildDotSprite);
    const crystalSprites = palette.map(buildCrystalSprite);

    const count = isMobile ? 28 : 50;

    const makeFlake = (randomY: boolean): Flake => {
      const layer = Math.random();
      const crystal = layer > 0.8;
      const size = crystal
        ? 14 + Math.random() * 9.5
        : layer > 0.45
        ? 7.5 + Math.random() * 5.5
        : 4.5 + Math.random() * 3.5;
      return {
        x: Math.random() * width,
        y: randomY ? Math.random() * height : -20 - Math.random() * 36,
        size,
        speedY: crystal
          ? 0.62 + Math.random() * 0.42
          : layer > 0.45
          ? 0.5 + Math.random() * 0.5
          : 0.28 + Math.random() * 0.28,
        speedX: (Math.random() - 0.5) * 0.16,
        swayPhase: Math.random() * Math.PI * 2,
        swayAmp: crystal ? 0.48 : 0.22 + Math.random() * 0.28,
        swaySpeed: 0.0007 + Math.random() * 0.0008,
        opacity: crystal
          ? 0.72 + Math.random() * 0.25
          : layer > 0.45
          ? 0.64 + Math.random() * 0.28
          : 0.4 + Math.random() * 0.24,
        rot: Math.random() * Math.PI * 2,
        rotSpeed: (Math.random() - 0.5) * 0.007,
        crystal,
        tintIdx: Math.floor(Math.random() * palette.length),
      };
    };

    const flakes: Flake[] = Array.from({ length: count }, () => makeFlake(true));

    let rafId = 0;
    let lastTime = performance.now();
    let lastScrollY = window.scrollY;
    let scrollWind = 0;
    let paused = document.hidden;

    const loop = (now: number) => {
      if (paused) {
        rafId = 0;
        return;
      }

      const elapsed = now - lastTime;
      if (elapsed < 15.5) {
        rafId = window.requestAnimationFrame(loop);
        return;
      }

      const dt = Math.min(36, elapsed) / 16.666;
      lastTime = now;

      const sy = window.scrollY;
      const scrollDelta = sy - lastScrollY;
      lastScrollY = sy;
      if (scrollDelta !== 0) {
        scrollWind = Math.max(-2.2, Math.min(2.2, scrollWind + scrollDelta * 0.012));
      }
      scrollWind *= Math.pow(0.9, dt);

      ctx.clearRect(0, 0, width, height);

      for (let i = 0; i < flakes.length; i++) {
        const f = flakes[i];
        f.swayPhase += f.swaySpeed * (dt * 16.666);
        f.x += (f.speedX + Math.sin(f.swayPhase) * f.swayAmp + scrollWind * 0.2) * dt;
        f.y += (f.speedY - scrollWind * 0.08) * dt;
        f.rot += f.rotSpeed * dt;

        if (f.y > height + 24) {
          flakes[i] = makeFlake(false);
          continue;
        }
        if (f.y < -48) {
          f.y = height + 12;
        }
        if (f.x > width + 24) f.x = -18;
        if (f.x < -24) f.x = width + 18;

        ctx.globalAlpha = f.opacity;
        const half = f.size * 0.5;
        if (f.crystal) {
          ctx.translate(f.x, f.y);
          ctx.rotate(f.rot);
          ctx.drawImage(crystalSprites[f.tintIdx], -half, -half, f.size, f.size);
          ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        } else {
          ctx.drawImage(dotSprites[f.tintIdx], f.x - half, f.y - half, f.size, f.size);
        }
      }
      ctx.globalAlpha = 1;

      rafId = window.requestAnimationFrame(loop);
    };

    const onVisibility = () => {
      paused = document.hidden;
      if (!paused && !rafId) {
        lastTime = performance.now();
        lastScrollY = window.scrollY;
        rafId = window.requestAnimationFrame(loop);
      }
    };

    let resizeTimer = 0;
    const onResize = () => {
      window.clearTimeout(resizeTimer);
      resizeTimer = window.setTimeout(setSize, 120);
    };

    window.addEventListener("resize", onResize, { passive: true });
    document.addEventListener("visibilitychange", onVisibility);
    rafId = window.requestAnimationFrame(loop);

    return () => {
      window.cancelAnimationFrame(rafId);
      window.clearTimeout(resizeTimer);
      window.removeEventListener("resize", onResize);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, [theme]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-20"
    />
  );
}
