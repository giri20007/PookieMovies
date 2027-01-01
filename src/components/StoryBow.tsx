"use client";

import React, { useEffect, useRef, useState } from "react";

interface StoryBowProps {
  /** Force luminous aura over dark mode (Berry) everywhere */
  alwaysDark?: boolean;
}

interface ActivePerch {
  el: HTMLElement;
  useLeft: boolean;
  tilt: number;
  scale: number;
  dark: boolean;
  docX: number;
  docY: number;
}

const TRAIL_COUNT = 4;

/**
 * Living PookieM butterfly/bow matching the main app's playful random-perching behavior:
 * - Picks visible cards, device frames, buttons, and headlines marked [data-bow-perch]
 * - Lands gently on their top-left or top-right corner with resting wing breathing
 * - Spontaneously hops to another random visible element every 3.4-5.4 seconds
 * - Follows scroll gracefully and lands on a nearby visible perch ~280ms after scrolling stops
 * - Tap/click makes it twirl with a sparkle burst and flutter away to a new random perch
 *
 * Performance: zero getBoundingClientRect() calls inside the rAF loop; only measures on hop/scroll-end.
 */
export function StoryBow({ alwaysDark = false }: StoryBowProps) {
  const bowRef = useRef<HTMLButtonElement>(null);
  const trailRefs = useRef<(HTMLSpanElement | null)[]>([]);
  const hopTriggerRef = useRef<(() => void) | null>(null);
  const alwaysDarkRef = useRef(alwaysDark);
  alwaysDarkRef.current = alwaysDark;
  const [burstKey, setBurstKey] = useState(0);
  const [showBurst, setShowBurst] = useState(false);

  const stateRef = useRef({
    curX: -100,
    curY: -100,
    startX: -100,
    startY: -100,
    targetX: -100,
    targetY: -100,
    flightStart: 0,
    flightDur: 900,
    arcDir: 1,
    arcAmp: 46,
    inFlight: false,
    curRot: 0,
    targetRot: -12,
    curScale: 1,
    targetScale: 1,
    curDark: true,
    initialized: false,
    trail: Array.from({ length: TRAIL_COUNT }, () => ({ x: -100, y: -100 })),
    lastClickTime: 0,
    lastWasFlying: false,
    lastWasDark: true,
  });

  useEffect(() => {
    const reduced =
      typeof window !== "undefined" &&
      window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    if (reduced) return;

    let activePerch: ActivePerch | null = null;
    let hopTimer = 0;
    let scrollSettleTimer = 0;
    let paused = document.hidden;

    const getElementPerchCoords = (
      el: HTMLElement,
      useLeft: boolean,
      vw: number,
      sy: number,
      sx: number
    ) => {
      const r = el.getBoundingClientRect();
      const padEdge = vw < 640 ? 22 : 28;
      // Sit right on the top corner edge like the main app's TravelingBow
      const rawX = useLeft ? r.left + 12 : r.right - 12;
      const x = Math.max(padEdge, Math.min(vw - padEdge, rawX));
      const y = r.top + 2;
      return { x, y, docX: x + sx, docY: y + sy };
    };

    const launchTo = (perch: ActivePerch, now: number) => {
      const s = stateRef.current;
      const vw = window.innerWidth;
      const vh = window.innerHeight;
      const sy = window.scrollY;
      const sx = window.scrollX;

      const coords = getElementPerchCoords(perch.el, perch.useLeft, vw, sy, sx);
      perch.docX = coords.docX;
      perch.docY = coords.docY;
      activePerch = perch;

      const destX = coords.x;
      const destY = Math.max(24, Math.min(vh - 28, coords.y));

      if (!s.initialized) {
        s.curX = destX;
        s.curY = destY;
        s.startX = destX;
        s.startY = destY;
        s.targetX = destX;
        s.targetY = destY;
        s.curRot = perch.tilt;
        s.targetRot = perch.tilt;
        s.curScale = perch.scale;
        s.targetScale = perch.scale;
        s.curDark = perch.dark;
        s.inFlight = false;
        s.trail.forEach((p) => {
          p.x = destX;
          p.y = destY;
        });
        s.initialized = true;
        return;
      }

      const dist = Math.hypot(destX - s.curX, destY - s.curY);
      s.startX = s.curX;
      s.startY = s.curY;
      s.targetX = destX;
      s.targetY = destY;
      s.targetRot = perch.tilt;
      s.targetScale = perch.scale;
      s.curDark = perch.dark;
      s.flightStart = now;
      s.flightDur = Math.max(620, Math.min(1320, 480 + dist * 1.15));
      s.arcDir = Math.random() < 0.5 ? 1 : -1;
      s.arcAmp = Math.min(76, 26 + dist * 0.14);
      s.inFlight = true;
    };

    const pickRandomVisiblePerch = (excludeEl?: HTMLElement | null) => {
      const vw = window.innerWidth;
      const vh = window.innerHeight;
      const sy = window.scrollY;
      const sx = window.scrollX;
      const nodes = document.querySelectorAll<HTMLElement>("[data-bow-perch]");
      if (nodes.length === 0) return;

      const candidates: ActivePerch[] = [];
      const fallback: ActivePerch[] = [];

      nodes.forEach((el) => {
        const r = el.getBoundingClientRect();
        if (r.width < 20 || r.height < 14) return;
        const fullyVisible =
          r.top >= 26 && r.top <= vh - 86 && r.right >= 36 && r.left <= vw - 36;
        if (!fullyVisible) return;

        const sideAttr = el.getAttribute("data-bow-side");
        const useLeft =
          sideAttr === "left"
            ? r.left > 24
            : sideAttr === "right"
            ? r.right > vw - 24
            : r.left < 28
            ? false
            : r.right > vw - 28
            ? true
            : Math.random() < 0.45;

        const tiltBase = useLeft ? -14 : 14;
        const customTilt = el.getAttribute("data-bow-tilt");
        const tilt =
          customTilt !== null
            ? Number(customTilt)
            : tiltBase + (Math.random() * 8 - 4);

        const scale = Number(el.getAttribute("data-bow-scale") || "0.94");
        const darkAttr = el.getAttribute("data-bow-dark");
        const dark = alwaysDarkRef.current
          ? true
          : darkAttr === "true"
          ? true
          : darkAttr === "false"
          ? false
          : r.top + sy < vh * 0.9;

        const coords = getElementPerchCoords(el, useLeft, vw, sy, sx);
        const item: ActivePerch = {
          el,
          useLeft,
          tilt,
          scale,
          dark,
          docX: coords.docX,
          docY: coords.docY,
        };

        if (el === excludeEl) {
          fallback.push(item);
        } else {
          candidates.push(item);
        }
      });

      const pool = candidates.length > 0 ? candidates : fallback;
      if (pool.length === 0) return;

      const chosen = pool[Math.floor(Math.random() * pool.length)];
      launchTo(chosen, performance.now());
    };

    const scheduleNextHop = () => {
      window.clearTimeout(hopTimer);
      if (paused) return;
      const delay = 3400 + Math.random() * 2100;
      hopTimer = window.setTimeout(() => {
        if (!paused) {
          pickRandomVisiblePerch(activePerch?.el);
          scheduleNextHop();
        }
      }, delay);
    };

    hopTriggerRef.current = () => {
      pickRandomVisiblePerch(activePerch?.el);
      scheduleNextHop();
    };

    // Start perched gracefully on a visible hero element right after layout settles
    const startTimer = window.setTimeout(() => {
      pickRandomVisiblePerch(null);
      scheduleNextHop();
    }, 320);

    // When scrolling, pause random hop timer and flutter onto a visible card after scroll stops
    const onScroll = () => {
      window.clearTimeout(scrollSettleTimer);
      scrollSettleTimer = window.setTimeout(() => {
        if (!paused) {
          const stillOnScreen =
            activePerch &&
            activePerch.docY - window.scrollY >= 24 &&
            activePerch.docY - window.scrollY <= window.innerHeight - 64;
          if (!stillOnScreen) {
            pickRandomVisiblePerch(activePerch?.el);
          } else {
            // Re-measure active perch position once scroll settles (zero layout cost during flight)
            const r = activePerch!.el.getBoundingClientRect();
            const coords = getElementPerchCoords(
              activePerch!.el,
              activePerch!.useLeft,
              window.innerWidth,
              window.scrollY,
              window.scrollX
            );
            if (r.width > 0 && r.height > 0) {
              activePerch!.docX = coords.docX;
              activePerch!.docY = coords.docY;
            }
          }
          scheduleNextHop();
        }
      }, 280);
    };

    const onResize = () => {
      if (activePerch) {
        const coords = getElementPerchCoords(
          activePerch.el,
          activePerch.useLeft,
          window.innerWidth,
          window.scrollY,
          window.scrollX
        );
        activePerch.docX = coords.docX;
        activePerch.docY = coords.docY;
      }
    };

    let rafId = 0;
    let lastTime = performance.now();

    const tick = (now: number) => {
      if (paused) {
        rafId = 0;
        return;
      }

      if (now - lastTime < 15.5) {
        rafId = window.requestAnimationFrame(tick);
        return;
      }
      lastTime = now;

      const s = stateRef.current;
      if (s.initialized) {
        const vw = window.innerWidth;
        const vh = window.innerHeight;
        const sy = window.scrollY;
        const sx = window.scrollX;

        if (activePerch && !s.inFlight) {
          // Stay glued seamlessly to the perched corner as the page scrolls (pure arithmetic, zero reflow)
          s.targetX = activePerch.docX - sx;
          s.targetY = activePerch.docY - sy;
          s.curX += (s.targetX - s.curX) * 0.25;
          s.curY += (s.targetY - s.curY) * 0.25;
          s.curRot += (s.targetRot - s.curRot) * 0.14;
          s.curScale += (s.targetScale - s.curScale) * 0.14;
        } else if (s.inFlight) {
          // Update destination smoothly if user scrolled mid-flight
          if (activePerch) {
            s.targetX = activePerch.docX - sx;
            s.targetY = Math.max(24, Math.min(vh - 28, activePerch.docY - sy));
          }
          const rawT = Math.min(1, (now - s.flightStart) / s.flightDur);
          // Smoothstep ease-in-out for natural takeoff & delicate landing
          const t = rawT * rawT * (3 - 2 * rawT);
          const arcEnv = Math.sin(rawT * Math.PI);
          const wobbleX = Math.sin(now * 0.009) * 6 * arcEnv;
          const wobbleY = Math.cos(now * 0.011) * 5 * arcEnv;
          const curveX = arcEnv * s.arcAmp * s.arcDir;
          const curveY = -arcEnv * Math.min(34, s.arcAmp * 0.55);

          s.curX = s.startX + (s.targetX - s.startX) * t + curveX + wobbleX;
          s.curY = s.startY + (s.targetY - s.startY) * t + curveY + wobbleY;

          const bank = (s.targetX - s.startX) * 0.045 * arcEnv;
          const desiredRot = s.targetRot * t + Math.max(-26, Math.min(26, bank));
          s.curRot += (desiredRot - s.curRot) * 0.22;
          s.curScale = s.targetScale + arcEnv * 0.14;

          if (rawT >= 1) {
            s.inFlight = false;
            s.curX = s.targetX;
            s.curY = s.targetY;
            s.curRot = s.targetRot;
            s.curScale = s.targetScale;
          }
        }

        const bow = bowRef.current;
        if (bow) {
          const idleBob = s.inFlight ? 0 : Math.sin(now * 0.0028) * 2.2;
          const sinceClick = now - s.lastClickTime;
          const spin =
            sinceClick < 650
              ? Math.sin((sinceClick / 650) * Math.PI) * 360
              : 0;
          const popScale =
            sinceClick < 450
              ? 1 + Math.sin((sinceClick / 450) * Math.PI) * 0.26
              : 1;

          const isMobile = vw < 640;
          const mobileFactor = isMobile ? 0.72 : 1;
          const cx = Math.max(20, Math.min(vw - 20, s.curX));
          const cy = Math.max(18, Math.min(vh - 18, s.curY + idleBob));

          const offView = s.targetY < -40 || s.targetY > vh + 40;
          bow.style.opacity = offView && !s.inFlight ? "0" : "1";
          bow.style.transform = `translate3d(${cx.toFixed(1)}px, ${cy.toFixed(1)}px, 0) translate(-50%, -50%) rotate(${(s.curRot + spin).toFixed(1)}deg) scale(${(s.curScale * mobileFactor * popScale).toFixed(3)})`;

          if (s.inFlight !== s.lastWasFlying) {
            s.lastWasFlying = s.inFlight;
            bow.setAttribute("data-flying", s.inFlight ? "true" : "false");
          }
          const effectiveDark = alwaysDarkRef.current || s.curDark;
          if (effectiveDark !== s.lastWasDark) {
            s.lastWasDark = effectiveDark;
            bow.setAttribute("data-dark", effectiveDark ? "true" : "false");
          }
        }

        // Update trailing silk sparkle wake while fluttering between elements
        s.trail[0].x += (s.curX - s.trail[0].x) * 0.34;
        s.trail[0].y += (s.curY - s.trail[0].y) * 0.34;
        for (let i = 1; i < TRAIL_COUNT; i++) {
          s.trail[i].x += (s.trail[i - 1].x - s.trail[i].x) * 0.3;
          s.trail[i].y += (s.trail[i - 1].y - s.trail[i].y) * 0.3;
        }
        for (let i = 0; i < TRAIL_COUNT; i++) {
          const dot = trailRefs.current[i];
          if (!dot) continue;
          if (!s.inFlight) {
            if (dot.style.opacity !== "0") dot.style.opacity = "0";
            continue;
          }
          const alpha = 0.72 - i * 0.16;
          const sz = Math.max(0.38, 1 - i * 0.17);
          dot.style.opacity = alpha.toFixed(2);
          dot.style.transform = `translate3d(${s.trail[i].x.toFixed(1)}px, ${s.trail[i].y.toFixed(1)}px, 0) translate(-50%, -50%) scale(${sz.toFixed(2)})`;
          dot.style.backgroundColor =
            i % 2 === 0 ? "#ff4d7c" : s.curDark ? "#fff7fa" : "#1b0a12";
        }
      }

      rafId = window.requestAnimationFrame(tick);
    };

    const onVisibility = () => {
      paused = document.hidden;
      if (paused) {
        window.clearTimeout(hopTimer);
      } else {
        scheduleNextHop();
        if (!rafId) {
          lastTime = performance.now();
          rafId = window.requestAnimationFrame(tick);
        }
      }
    };

    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onResize, { passive: true });
    document.addEventListener("visibilitychange", onVisibility);
    rafId = window.requestAnimationFrame(tick);

    return () => {
      hopTriggerRef.current = null;
      window.cancelAnimationFrame(rafId);
      window.clearTimeout(startTimer);
      window.clearTimeout(hopTimer);
      window.clearTimeout(scrollSettleTimer);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onResize);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, []);

  const handleTap = () => {
    stateRef.current.lastClickTime = performance.now();
    setBurstKey((k) => k + 1);
    setShowBurst(true);
    window.setTimeout(() => setShowBurst(false), 750);
    // Startle the bow so it flutters right away onto another random visible element!
    window.setTimeout(() => hopTriggerRef.current?.(), 160);
  };

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-30 overflow-hidden"
    >
      {/* Fading silk sparkle wake during flights */}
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

      {/* The Living Randomly-Perching PookieM Bow */}
      <button
        ref={bowRef}
        type="button"
        tabIndex={-1}
        onClick={handleTap}
        aria-label="Playful PookieM bow — tap to make it fly"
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
