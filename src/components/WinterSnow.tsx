"use client";

import React, { useEffect, useRef } from "react";

interface WinterSnowProps {
  active: boolean;
}

interface Flake {
  x: number;
  y: number;
  r: number;
  speedY: number;
  speedX: number;
  swayPhase: number;
  swayAmp: number;
  swaySpeed: number;
  opacity: number;
  rot: number;
  rotSpeed: number;
  crystal: boolean;
  tint: string;
}

/**
 * Lightweight 60/120fps canvas snowfall tuned for both blush paper and dark plum sections.
 * Automatically scales flake count for mobile vs desktop and respects prefers-reduced-motion.
 */
export function WinterSnow({ active }: WinterSnowProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    if (!active) return;
    if (typeof window === "undefined") return;
    if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return;

    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let width = window.innerWidth;
    let height = window.innerHeight;
    let dpr = Math.min(window.devicePixelRatio || 1, 2);

    const resize = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();

    const isMobile = width < 640;
    const count = isMobile ? 38 : 72;
    const tints = [
      "255, 252, 254", // crisp snow white
      "255, 240, 246", // soft blush frost
      "232, 243, 255", // gentle icy tint
    ];

    const makeFlake = (randomY: boolean): Flake => {
      const layer = Math.random();
      const isCrystal = layer > 0.84;
      const r = isCrystal
        ? 4.2 + Math.random() * 3.6
        : layer > 0.45
        ? 2.0 + Math.random() * 1.9
        : 1.0 + Math.random() * 1.3;
      return {
        x: Math.random() * width,
        y: randomY ? Math.random() * height : -14 - Math.random() * 40,
        r,
        speedY: isCrystal
          ? 0.55 + Math.random() * 0.45
          : layer > 0.45
          ? 0.45 + Math.random() * 0.55
          : 0.25 + Math.random() * 0.3,
        speedX: (Math.random() - 0.5) * 0.18,
        swayPhase: Math.random() * Math.PI * 2,
        swayAmp: isCrystal ? 0.55 : 0.22 + Math.random() * 0.35,
        swaySpeed: 0.0006 + Math.random() * 0.001,
        opacity: isCrystal
          ? 0.58 + Math.random() * 0.28
          : layer > 0.45
          ? 0.5 + Math.random() * 0.3
          : 0.3 + Math.random() * 0.25,
        rot: Math.random() * Math.PI * 2,
        rotSpeed: (Math.random() - 0.5) * 0.008,
        crystal: isCrystal,
        tint: tints[Math.floor(Math.random() * tints.length)],
      };
    };

    const flakes: Flake[] = Array.from({ length: count }, () => makeFlake(true));

    // Subtle scroll-linked breeze momentum
    let lastScrollY = window.scrollY;
    let scrollWind = 0;
    const onScroll = () => {
      const sy = window.scrollY;
      const delta = sy - lastScrollY;
      lastScrollY = sy;
      scrollWind = Math.max(-2.6, Math.min(2.6, scrollWind + delta * 0.015));
    };

    const drawCrystal = (f: Flake) => {
      ctx.save();
      ctx.translate(f.x, f.y);
      ctx.rotate(f.rot);
      ctx.strokeStyle = `rgba(${f.tint}, ${f.opacity.toFixed(3)})`;
      ctx.shadowColor = "rgba(27, 10, 18, 0.22)";
      ctx.shadowBlur = 3;
      ctx.lineWidth = 1.15;
      ctx.lineCap = "round";
      const r = f.r;
      for (let i = 0; i < 6; i++) {
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(0, -r);
        // Tiny side barbs for authentic snowflake silhouette
        ctx.moveTo(0, -r * 0.58);
        ctx.lineTo(-r * 0.28, -r * 0.8);
        ctx.moveTo(0, -r * 0.58);
        ctx.lineTo(r * 0.28, -r * 0.8);
        ctx.stroke();
        ctx.rotate(Math.PI / 3);
      }
      ctx.restore();
    };

    let rafId = 0;
    let lastTime = performance.now();

    const loop = (now: number) => {
      const dt = Math.min(34, now - lastTime) / 16.666;
      lastTime = now;

      // Decay scroll wind gently
      scrollWind *= Math.pow(0.92, dt);

      ctx.clearRect(0, 0, width, height);

      for (let i = 0; i < flakes.length; i++) {
        const f = flakes[i];
        f.swayPhase += f.swaySpeed * (dt * 16.666);
        f.x += (f.speedX + Math.sin(f.swayPhase) * f.swayAmp + scrollWind * 0.25) * dt;
        f.y += (f.speedY - scrollWind * 0.12) * dt;
        f.rot += f.rotSpeed * dt;

        // Wrap around viewport smoothly
        if (f.y > height + 16) {
          flakes[i] = makeFlake(false);
          continue;
        }
        if (f.y < -48) {
          f.y = height + 10;
        }
        if (f.x > width + 18) f.x = -14;
        if (f.x < -18) f.x = width + 14;

        if (f.crystal) {
          drawCrystal(f);
        } else {
          // Crisp, shadowBlur-free circles stay 120fps even on budget mobile GPUs
          if (f.r > 1.9) {
            ctx.beginPath();
            ctx.arc(f.x, f.y, f.r + 0.9, 0, Math.PI * 2);
            ctx.fillStyle = `rgba(27, 10, 18, ${(f.opacity * 0.12).toFixed(3)})`;
            ctx.fill();
          }
          ctx.beginPath();
          ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
          ctx.fillStyle = `rgba(${f.tint}, ${f.opacity.toFixed(3)})`;
          ctx.fill();
        }
      }

      rafId = window.requestAnimationFrame(loop);
    };

    window.addEventListener("resize", resize, { passive: true });
    window.addEventListener("scroll", onScroll, { passive: true });
    rafId = window.requestAnimationFrame(loop);

    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener("resize", resize);
      window.removeEventListener("scroll", onScroll);
    };
  }, [active]);

  if (!active) return null;

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-20"
    />
  );
}
