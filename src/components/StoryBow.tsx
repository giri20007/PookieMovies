"use client";

import React, { useEffect, useRef, useState } from "react";

interface StoryBowProps {
  /** Ordered data-bow-stop attribute values to fly between on scroll */
  stops: string[];
}

interface Pt {
  x: number;
  y: number;
  rot: number;
  scale: number;
  dark: boolean;
}

const TRAIL_COUNT = 5;

export function StoryBow({ stops }: StoryBowProps) {
  const bowRef = useRef<HTMLButtonElement>(null);
  const trailRefs = useRef<(HTMLSpanElement | null)[]>([]);
  const [burstKey, setBurstKey] = useState(0);
  const [showBurst, setShowBurst] = useState(false);

  // Physics state kept outside React renders for locked 60/120fps
  const stateRef = useRef({
    curX: -100,
    curY: -100,
    curRot: 0,
    curScale: 1,
    curDark: false,
    initialized: false,
    flapSpeed: 0,
    trail: Array.from({ length: TRAIL_COUNT }, () => ({ x: -100, y: -100 })),
    lastClickTime: 0,
  });

  useEffect(() => {
    const reduced =
      typeof window !== "undefined" &&
      window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    if (reduced) return;

    const getAnchorViewportPos = (id: string): Pt | null => {
      const el = document.querySelector<HTMLElement>(`[data-bow-stop="${id}"]`);
      if (!el) return null;
      const r = el.getBoundingClientRect();
      if (r.width === 0 && r.height === 0) return null;
      const dark = el.getAttribute("data-bow-dark") === "true";
      const tilt = Number(el.getAttribute("data-bow-tilt") || "0");
      const scale = Number(el.getAttribute("data-bow-scale") || "1");
      return {
        x: r.left + r.width / 2,
        y: r.top + r.height / 2,
        rot: tilt,
        scale,
        dark,
      };
    };

    const computeTarget = (): Pt | null => {
      const focusY = window.innerHeight * 0.42;
      const anchors: { pt: Pt; docY: number }[] = [];
      const sy = window.scrollY;

      for (const id of stops) {
        const pt = getAnchorViewportPos(id);
        if (pt) {
          anchors.push({ pt, docY: pt.y + sy });
        }
      }
      if (anchors.length === 0) return null;
      anchors.sort((a, b) => a.docY - b.docY);

      const scrollFocus = sy + focusY;
      if (sy < 40 || scrollFocus <= anchors[0].docY) return anchors[0].pt;
      if (scrollFocus >= anchors[anchors.length - 1].docY) {
        return anchors[anchors.length - 1].pt;
      }

      // Interpolate smoothly along a curved arc between the two surrounding stops
      for (let i = 0; i < anchors.length - 1; i++) {
        const a = anchors[i];
        const b = anchors[i + 1];
        if (scrollFocus >= a.docY && scrollFocus <= b.docY) {
          const span = Math.max(1, b.docY - a.docY);
          const rawT = (scrollFocus - a.docY) / span;
          // Smoothstep easing for graceful departure and soft landing
          const t = rawT * rawT * (3 - 2 * rawT);
          // Graceful curved horizontal swoosh proportional to travel distance
          const dir = i % 2 === 0 ? 1 : -1;
          const arcAmp = Math.min(72, Math.abs(b.pt.x - a.pt.x) * 0.25 + 26);
          const arcX = Math.sin(rawT * Math.PI) * arcAmp * dir;
          const arcY = -Math.sin(rawT * Math.PI) * 18;
          const bankRot = (b.pt.x - a.pt.x) * 0.045 * Math.sin(rawT * Math.PI);

          return {
            x: a.pt.x + (b.pt.x - a.pt.x) * t + arcX,
            y: a.pt.y + (b.pt.y - a.pt.y) * t + arcY,
            rot: a.pt.rot + (b.pt.rot - a.pt.rot) * t + Math.max(-22, Math.min(22, bankRot)),
            scale:
              a.pt.scale +
              (b.pt.scale - a.pt.scale) * t +
              Math.sin(rawT * Math.PI) * 0.12,
            dark: t < 0.5 ? a.pt.dark : b.pt.dark,
          };
        }
      }
      return anchors[0].pt;
    };

    let rafId = 0;
    const tick = (now: number) => {
      const target = computeTarget();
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
          // Spring-damped follow for liquid-smooth UX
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

        // Update silk sparkle wake
        s.trail[0].x += (s.curX - s.trail[0].x) * 0.34;
        s.trail[0].y += (s.curY - s.trail[0].y) * 0.34;
        for (let i = 1; i < TRAIL_COUNT; i++) {
          s.trail[i].x += (s.trail[i - 1].x - s.trail[i].x) * 0.3;
          s.trail[i].y += (s.trail[i - 1].y - s.trail[i].y) * 0.3;
        }

        const bow = bowRef.current;
        if (bow) {
          // Subtle idle breathing bob + playful twirl on tap
          const idleBob = Math.sin(now * 0.0028) * 3.5;
          const sinceClick = now - s.lastClickTime;
          const spin =
            sinceClick < 650
              ? Math.sin((sinceClick / 650) * Math.PI) * 360
              : 0;
          const popScale =
            sinceClick < 450
              ? 1 + Math.sin((sinceClick / 450) * Math.PI) * 0.28
              : 1;

          // Keep bow cleanly inside viewport margins (scaled down gracefully on phones)
          const isMobile = window.innerWidth < 640;
          const mobileFactor = isMobile ? 0.7 : 1;
          const pad = isMobile ? 22 : 26;
          const cx = Math.max(pad, Math.min(window.innerWidth - pad, s.curX));
          const cy = Math.max(pad, Math.min(window.innerHeight - pad, s.curY + idleBob));

          bow.style.opacity = "1";
          bow.style.transform = `translate3d(${cx.toFixed(1)}px, ${cy.toFixed(1)}px, 0) translate(-50%, -50%) rotate(${(s.curRot + spin).toFixed(1)}deg) scale(${(s.curScale * mobileFactor * popScale).toFixed(3)})`;
          bow.setAttribute("data-flying", s.flapSpeed > 0.12 ? "true" : "false");
          bow.setAttribute("data-dark", s.curDark ? "true" : "false");
        }

        // Update trailing silk dots
        for (let i = 0; i < TRAIL_COUNT; i++) {
          const dot = trailRefs.current[i];
          if (!dot) continue;
          const alpha = s.flapSpeed * (0.65 - i * 0.11);
          const sz = Math.max(0.35, 1 - i * 0.15);
          dot.style.opacity = alpha > 0.02 ? alpha.toFixed(3) : "0";
          dot.style.transform = `translate3d(${s.trail[i].x.toFixed(1)}px, ${s.trail[i].y.toFixed(1)}px, 0) translate(-50%, -50%) scale(${sz.toFixed(2)})`;
          dot.style.backgroundColor =
            i % 2 === 0 ? "#ff4d7c" : s.curDark ? "#f7dce6" : "#1b0a12";
        }
      }

      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, [stops]);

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
