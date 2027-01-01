"use client";

import React, { useEffect, useRef, useState } from "react";

interface StoryBowProps {
  /** Ordered data-bow-stop attribute values to fly between on scroll */
  stops: string[];
  /** Force luminous dark-background glow & cream sparkle dots everywhere */
  alwaysDark?: boolean;
}

interface CachedAnchor {
  docX: number;
  docY: number;
  rot: number;
  scale: number;
  dark: boolean;
}

interface Pt {
  x: number;
  y: number;
  rot: number;
  scale: number;
  dark: boolean;
}

const TRAIL_COUNT = 4;

export function StoryBow({ stops, alwaysDark = false }: StoryBowProps) {
  const bowRef = useRef<HTMLButtonElement>(null);
  const trailRefs = useRef<(HTMLSpanElement | null)[]>([]);
  const [burstKey, setBurstKey] = useState(0);
  const [showBurst, setShowBurst] = useState(false);

  // Physics state kept outside React renders for locked 60fps
  const stateRef = useRef({
    curX: -100,
    curY: -100,
    curRot: 0,
    curScale: 1,
    curDark: alwaysDark,
    initialized: false,
    flapSpeed: 0,
    trail: Array.from({ length: TRAIL_COUNT }, () => ({ x: -100, y: -100 })),
    lastClickTime: 0,
    lastWasFlying: false,
    lastWasDark: alwaysDark,
  });

  useEffect(() => {
    const reduced =
      typeof window !== "undefined" &&
      window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    if (reduced) return;

    // Cache stop coordinates in document space to avoid getBoundingClientRect() layout thrashing on every frame
    let cachedAnchors: CachedAnchor[] = [];
    const measureAnchors = () => {
      const sy = window.scrollY;
      const sx = window.scrollX;
      const list: CachedAnchor[] = [];
      for (const id of stops) {
        const el = document.querySelector<HTMLElement>(`[data-bow-stop="${id}"]`);
        if (!el) continue;
        const r = el.getBoundingClientRect();
        if (r.width === 0 && r.height === 0) continue;
        list.push({
          docX: r.left + r.width / 2 + sx,
          docY: r.top + r.height / 2 + sy,
          rot: Number(el.getAttribute("data-bow-tilt") || "0"),
          scale: Number(el.getAttribute("data-bow-scale") || "1"),
          dark: alwaysDark || el.getAttribute("data-bow-dark") === "true",
        });
      }
      list.sort((a, b) => a.docY - b.docY);
      cachedAnchors = list;
    };

    measureAnchors();
    // Re-measure cleanly once images/fonts settle
    const settleTimers = [
      window.setTimeout(measureAnchors, 450),
      window.setTimeout(measureAnchors, 1400),
    ];

    let resizeTimer = 0;
    const onResize = () => {
      window.clearTimeout(resizeTimer);
      resizeTimer = window.setTimeout(measureAnchors, 120);
    };
    window.addEventListener("resize", onResize, { passive: true });
    window.addEventListener("load", measureAnchors, { once: true });

    const computeTarget = (sy: number, vh: number): Pt | null => {
      if (cachedAnchors.length === 0) return null;
      const focusY = vh * 0.42;
      const scrollFocus = sy + focusY;

      const toViewport = (a: CachedAnchor): Pt => ({
        x: a.docX,
        y: a.docY - sy,
        rot: a.rot,
        scale: a.scale,
        dark: a.dark,
      });

      if (sy < 40 || scrollFocus <= cachedAnchors[0].docY) {
        return toViewport(cachedAnchors[0]);
      }
      const last = cachedAnchors[cachedAnchors.length - 1];
      if (scrollFocus >= last.docY) {
        return toViewport(last);
      }

      for (let i = 0; i < cachedAnchors.length - 1; i++) {
        const a = cachedAnchors[i];
        const b = cachedAnchors[i + 1];
        if (scrollFocus >= a.docY && scrollFocus <= b.docY) {
          const span = Math.max(1, b.docY - a.docY);
          const rawT = (scrollFocus - a.docY) / span;
          const t = rawT * rawT * (3 - 2 * rawT);
          const dir = i % 2 === 0 ? 1 : -1;
          const arcAmp = Math.min(68, Math.abs(b.docX - a.docX) * 0.24 + 24);
          const arcX = Math.sin(rawT * Math.PI) * arcAmp * dir;
          const arcY = -Math.sin(rawT * Math.PI) * 16;
          const bankRot = (b.docX - a.docX) * 0.045 * Math.sin(rawT * Math.PI);

          return {
            x: a.docX + (b.docX - a.docX) * t + arcX,
            y: a.docY - sy + (b.docY - a.docY) * t + arcY,
            rot: a.rot + (b.rot - a.rot) * t + Math.max(-22, Math.min(22, bankRot)),
            scale: a.scale + (b.scale - a.scale) * t + Math.sin(rawT * Math.PI) * 0.1,
            dark: alwaysDark || (t < 0.5 ? a.dark : b.dark),
          };
        }
      }
      return toViewport(cachedAnchors[0]);
    };

    let rafId = 0;
    let lastTime = performance.now();
    let paused = document.hidden;

    const tick = (now: number) => {
      if (paused) {
        rafId = 0;
        return;
      }

      // Pace to <=60fps for smooth, cool mobile performance
      if (now - lastTime < 15.5) {
        rafId = window.requestAnimationFrame(tick);
        return;
      }
      lastTime = now;

      const sy = window.scrollY;
      const vw = window.innerWidth;
      const vh = window.innerHeight;
      const target = computeTarget(sy, vh);
      const s = stateRef.current;

      if (target) {
        if (!s.initialized) {
          s.curX = target.x;
          s.curY = target.y;
          s.curRot = target.rot;
          s.curScale = target.scale;
          s.curDark = target.dark;
          s.trail.forEach((p) => {
            p.x = target.x;
            p.y = target.y;
          });
          s.initialized = true;
        } else {
          const dx = target.x - s.curX;
          const dy = target.y - s.curY;
          s.curX += dx * 0.16;
          s.curY += dy * 0.16;
          s.curRot += (target.rot - s.curRot) * 0.14;
          s.curScale += (target.scale - s.curScale) * 0.14;
          s.curDark = target.dark;

          const speed = Math.hypot(dx, dy);
          s.flapSpeed += (Math.min(1, speed / 18) - s.flapSpeed) * 0.18;
        }

        const bow = bowRef.current;
        if (bow) {
          const idleBob = Math.sin(now * 0.0028) * 3.2;
          const sinceClick = now - s.lastClickTime;
          const spin =
            sinceClick < 650
              ? Math.sin((sinceClick / 650) * Math.PI) * 360
              : 0;
          const popScale =
            sinceClick < 450
              ? 1 + Math.sin((sinceClick / 450) * Math.PI) * 0.28
              : 1;

          const isMobile = vw < 640;
          const mobileFactor = isMobile ? 0.7 : 1;
          const pad = isMobile ? 22 : 26;
          const cx = Math.max(pad, Math.min(vw - pad, s.curX));
          const cy = Math.max(pad, Math.min(vh - pad, s.curY + idleBob));

          bow.style.opacity = "1";
          bow.style.transform = `translate3d(${cx.toFixed(1)}px, ${cy.toFixed(1)}px, 0) translate(-50%, -50%) rotate(${(s.curRot + spin).toFixed(1)}deg) scale(${(s.curScale * mobileFactor * popScale).toFixed(3)})`;

          const isFlying = s.flapSpeed > 0.12;
          if (isFlying !== s.lastWasFlying) {
            s.lastWasFlying = isFlying;
            bow.setAttribute("data-flying", isFlying ? "true" : "false");
          }
          if (s.curDark !== s.lastWasDark) {
            s.lastWasDark = s.curDark;
            bow.setAttribute("data-dark", s.curDark ? "true" : "false");
          }
        }

        // Update trailing silk dots only while visible
        s.trail[0].x += (s.curX - s.trail[0].x) * 0.34;
        s.trail[0].y += (s.curY - s.trail[0].y) * 0.34;
        for (let i = 1; i < TRAIL_COUNT; i++) {
          s.trail[i].x += (s.trail[i - 1].x - s.trail[i].x) * 0.3;
          s.trail[i].y += (s.trail[i - 1].y - s.trail[i].y) * 0.3;
        }
        const activeTrail = s.flapSpeed > 0.04;
        for (let i = 0; i < TRAIL_COUNT; i++) {
          const dot = trailRefs.current[i];
          if (!dot) continue;
          if (!activeTrail) {
            if (dot.style.opacity !== "0") dot.style.opacity = "0";
            continue;
          }
          const alpha = s.flapSpeed * (0.68 - i * 0.14);
          const sz = Math.max(0.38, 1 - i * 0.17);
          dot.style.opacity = alpha > 0.02 ? alpha.toFixed(2) : "0";
          dot.style.transform = `translate3d(${s.trail[i].x.toFixed(1)}px, ${s.trail[i].y.toFixed(1)}px, 0) translate(-50%, -50%) scale(${sz.toFixed(2)})`;
          dot.style.backgroundColor =
            i % 2 === 0 ? "#ff4d7c" : s.curDark ? "#fff7fa" : "#1b0a12";
        }
      }

      rafId = window.requestAnimationFrame(tick);
    };

    const onVisibility = () => {
      paused = document.hidden;
      if (!paused && !rafId) {
        lastTime = performance.now();
        rafId = window.requestAnimationFrame(tick);
      }
    };

    document.addEventListener("visibilitychange", onVisibility);
    rafId = window.requestAnimationFrame(tick);

    return () => {
      window.cancelAnimationFrame(rafId);
      settleTimers.forEach((t) => window.clearTimeout(t));
      window.clearTimeout(resizeTimer);
      window.removeEventListener("resize", onResize);
      window.removeEventListener("load", measureAnchors);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, [stops, alwaysDark]);

  const handleTap = () => {
    stateRef.current.lastClickTime = performance.now();
    setBurstKey((k) => k + 1);
    setShowBurst(true);
    window.setTimeout(() => setShowBurst(false), 750);
  };

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-30 overflow-hidden"
    >
      {/* Fading silk sparkle wake */}
      {Array.from({ length: TRAIL_COUNT }).map((_, i) => (
        <span
          key={i}
          ref={(el) => {
            trailRefs.current[i] = el;
          }}
          className="fixed left-0 top-0 h-2 w-2 rounded-full opacity-0"
          style={{ willChange: "transform, opacity" }}
        />
      ))}

      {/* The Living Traveling PookieM Bow */}
      <button
        ref={bowRef}
        type="button"
        tabIndex={-1}
        onClick={handleTap}
        aria-label="Playful PookieM bow"
        className="story-bow pointer-events-auto fixed left-0 top-0 flex h-12 w-14 cursor-pointer items-center justify-center bg-transparent opacity-0 transition-[filter] duration-300 focus:outline-none"
        style={{ willChange: "transform, opacity" }}
      >
        <svg viewBox="0 0 64 46" className="h-full w-full overflow-visible">
          <g className="story-bow-left">
            <path
              d="M32 21C22 7 7 11 9 23c2 11 16 7 23-2Z"
              fill="#ff4d7c"
              stroke="#1b0a12"
              strokeWidth="2.8"
              strokeLinejoin="round"
            />
            <path
              d="M28 24 19 42l8-4 4 6 2-19Z"
              fill="#e63768"
              stroke="#1b0a12"
              strokeWidth="2.4"
              strokeLinejoin="round"
            />
          </g>
          <g className="story-bow-right">
            <path
              d="M32 21C42 7 57 11 55 23c-2 11-16 7-23-2Z"
              fill="#ff4d7c"
              stroke="#1b0a12"
              strokeWidth="2.8"
              strokeLinejoin="round"
            />
            <path
              d="M36 24l9 18-8-4-4 6-2-19Z"
              fill="#e63768"
              stroke="#1b0a12"
              strokeWidth="2.4"
              strokeLinejoin="round"
            />
          </g>
          <ellipse
            cx="32"
            cy="21"
            rx="7.5"
            ry="6.5"
            fill="#fffafc"
            stroke="#1b0a12"
            strokeWidth="2.8"
          />
          <circle cx="29.5" cy="21" r="1.25" fill="#1b0a12" />
          <circle cx="34.5" cy="21" r="1.25" fill="#1b0a12" />
        </svg>

        {/* Tap sparkle burst */}
        {showBurst && (
          <span key={burstKey} className="pointer-events-none absolute inset-0">
            {[0, 60, 120, 180, 240, 300].map((deg, idx) => (
              <span
                key={deg}
                className="story-burst-dot absolute left-1/2 top-1/2 h-2 w-2 rounded-full"
                style={
                  {
                    backgroundColor: idx % 2 === 0 ? "#ff4d7c" : "#fffafc",
                    "--angle": `${deg}deg`,
                  } as React.CSSProperties
                }
              />
            ))}
          </span>
        )}
      </button>
    </div>
  );
}
