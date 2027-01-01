"use client";

import React, { useEffect, useRef, useState } from "react";

interface StoryBowProps {
  /** Force luminous rose aura over dark mode (Berry) everywhere */
  alwaysDark?: boolean;
}

interface DocBox {
  left: number;
  right: number;
  top: number;
  bottom: number;
}

interface ActivePerch {
  el: HTMLElement;
  useLeft: boolean;
  scale: number;
  dark: boolean;
  docX: number;
  docY: number;
}

const TRAIL_COUNT = 4;
const FADE_OVER_TEXT = 0.24;

function ButterflyWing() {
  return (
    <svg
      viewBox="0 0 50 100"
      width="100%"
      height="100%"
      className="overflow-visible block"
    >
      <g
        fill="url(#pkmBfRoseSingle)"
        stroke="#1b0a12"
        strokeWidth="2.8"
        strokeLinejoin="round"
      >
        <path d="M1 48C6 20 26 4 47 8C53 24 40 47 1 52Z" />
        <path d="M1 51C28 46 48 62 40 78C34 97 9 90 1 58Z" />
      </g>
      <path
        d="M2 49L38 16M2 49L42 31M2 54L34 76M2 54L18 82"
        stroke="#1b0a12"
        strokeWidth="1.05"
        strokeOpacity="0.65"
        fill="none"
      />
      <g fill="#fffafc">
        <circle cx="42" cy="14" r="2.2" />
        <circle cx="44" cy="22" r="1.5" />
        <circle cx="35" cy="83" r="2" />
      </g>
    </svg>
  );
}

function ButterflyBody() {
  return (
    <svg viewBox="0 0 100 100" width="100%" height="100%" className="block">
      <ellipse cx="50" cy="54" rx="3.2" ry="23" fill="#1b0a12" />
      <circle cx="50" cy="30" r="4.2" fill="#1b0a12" />
      <path
        d="M49 28Q44 14 36 11M51 28Q56 14 64 11"
        stroke="#f4c76b"
        strokeWidth="1.7"
        strokeLinecap="round"
        fill="none"
      />
      <circle cx="36" cy="11" r="1.5" fill="#f4c76b" />
      <circle cx="64" cy="11" r="1.5" fill="#f4c76b" />
    </svg>
  );
}

/**
 * Single 3D hinged-wing PookieM Rose butterfly combining all original StoryBow features:
 * - True perspective rotateY() flapping wings with veined rose/blush/plum gradient & gold antennae
 * - Randomly perches on visible [data-bow-perch] card, button & device corners with slow resting wing-breathing
 * - Spontaneously hops every 3.4-5.5s, steering head-first along curved arcs with a fading sparkle wake
 * - Stays glued to its corner while scrolling; flutters to a new visible perch 280ms after scroll stops
 * - Tap/click triggers a 360° twirl + sparkle burst and sends it flying immediately to a new perch
 * - Auto-fades subtly when crossing text (cached document-space rects — zero rAF layout reflow)
 * - Paced <=60fps, pauses when hidden, respects prefers-reduced-motion
 */
export function StoryBow({ alwaysDark = false }: StoryBowProps) {
  const bfRef = useRef<HTMLButtonElement>(null);
  const trailRefs = useRef<(HTMLSpanElement | null)[]>([]);
  const hopTriggerRef = useRef<(() => void) | null>(null);
  const burstTimerRef = useRef(0);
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
    curAngleDeg: -14,
    targetRestDeg: -14,
    flightStart: 0,
    flightDur: 900,
    arcDir: 1,
    arcAmp: 46,
    inFlight: false,
    curScale: 1,
    targetScale: 1,
    curDark: true,
    initialized: false,
    trail: Array.from({ length: TRAIL_COUNT }, () => ({ x: -100, y: -100 })),
    lastClickTime: 0,
    lastWasResting: null as boolean | null,
    lastWasDark: null as boolean | null,
    lastOpacity: "",
  });

  useEffect(() => {
    if (typeof window === "undefined") return;
    if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return;

    let activePerch: ActivePerch | null = null;
    let textBoxes: DocBox[] = [];
    let hopTimer = 0;
    let scrollSettleTimer = 0;
    let paused = document.hidden;

    const measureTextBoxes = () => {
      const sy = window.scrollY;
      const sx = window.scrollX;
      textBoxes = Array.from(
        document.querySelectorAll<HTMLElement>("h1,h2,h3,p")
      )
        .map((el) => {
          const r = el.getBoundingClientRect();
          return {
            left: r.left + sx,
            right: r.right + sx,
            top: r.top + sy,
            bottom: r.bottom + sy,
          };
        })
        .filter((b) => b.right - b.left > 16 && b.bottom - b.top > 10);
    };

    const getPerchCoords = (
      el: HTMLElement,
      useLeft: boolean,
      vw: number,
      sy: number,
      sx: number
    ) => {
      const r = el.getBoundingClientRect();
      const padEdge = vw < 640 ? 22 : 28;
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

      const coords = getPerchCoords(perch.el, perch.useLeft, vw, sy, sx);
      perch.docX = coords.docX;
      perch.docY = coords.docY;
      activePerch = perch;

      const destX = coords.x;
      const destY = Math.max(24, Math.min(vh - 28, coords.y));
      const restDeg = perch.useLeft ? -18 : 18;

      if (!s.initialized) {
        s.curX = destX;
        s.curY = destY;
        s.startX = destX;
        s.startY = destY;
        s.targetX = destX;
        s.targetY = destY;
        s.curAngleDeg = restDeg;
        s.targetRestDeg = restDeg;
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
      s.targetRestDeg = restDeg;
      s.targetScale = perch.scale;
      s.curDark = perch.dark;
      s.flightStart = now;
      s.flightDur = Math.max(680, Math.min(1380, 500 + dist * 1.15));
      s.arcDir = Math.random() < 0.5 ? 1 : -1;
      s.arcAmp = Math.min(78, 28 + dist * 0.14);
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
        const visible =
          r.top >= 28 && r.top <= vh - 86 && r.right >= 36 && r.left <= vw - 36;
        if (!visible) return;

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

        const scale = Number(el.getAttribute("data-bow-scale") || "1");
        const darkAttr = el.getAttribute("data-bow-dark");
        const dark = alwaysDarkRef.current
          ? true
          : darkAttr === "true"
          ? true
          : darkAttr === "false"
          ? false
          : r.top + sy < vh * 0.85;

        const coords = getPerchCoords(el, useLeft, vw, sy, sx);
        const item: ActivePerch = {
          el,
          useLeft,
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
      launchTo(pool[Math.floor(Math.random() * pool.length)], performance.now());
    };

    const scheduleNextHop = () => {
      window.clearTimeout(hopTimer);
      if (paused) return;
      hopTimer = window.setTimeout(() => {
        if (!paused) {
          pickRandomVisiblePerch(activePerch?.el);
          scheduleNextHop();
        }
      }, 3400 + Math.random() * 2100);
    };

    hopTriggerRef.current = () => {
      pickRandomVisiblePerch(activePerch?.el);
      scheduleNextHop();
    };

    measureTextBoxes();
    const startTimer = window.setTimeout(() => {
      measureTextBoxes();
      pickRandomVisiblePerch(null);
      scheduleNextHop();
    }, 320);

    const onScroll = () => {
      window.clearTimeout(scrollSettleTimer);
      scrollSettleTimer = window.setTimeout(() => {
        if (paused) return;
        const stillOnScreen =
          activePerch &&
          activePerch.docY - window.scrollY >= 24 &&
          activePerch.docY - window.scrollY <= window.innerHeight - 64;
        if (!stillOnScreen) {
          pickRandomVisiblePerch(activePerch?.el);
        } else if (activePerch) {
          const r = activePerch.el.getBoundingClientRect();
          if (r.width > 0 && r.height > 0) {
            const coords = getPerchCoords(
              activePerch.el,
              activePerch.useLeft,
              window.innerWidth,
              window.scrollY,
              window.scrollX
            );
            activePerch.docX = coords.docX;
            activePerch.docY = coords.docY;
          }
        }
        scheduleNextHop();
      }, 280);
    };

    let resizeTimer = 0;
    const onResize = () => {
      window.clearTimeout(resizeTimer);
      resizeTimer = window.setTimeout(() => {
        measureTextBoxes();
        if (activePerch) {
          const coords = getPerchCoords(
            activePerch.el,
            activePerch.useLeft,
            window.innerWidth,
            window.scrollY,
            window.scrollX
          );
          activePerch.docX = coords.docX;
          activePerch.docY = coords.docY;
        }
      }, 140);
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
          s.targetX = activePerch.docX - sx;
          s.targetY = activePerch.docY - sy;
          s.curX += (s.targetX - s.curX) * 0.25;
          s.curY += (s.targetY - s.curY) * 0.25;
          // Smooth angular ease to perch angle
          const diff = ((s.targetRestDeg - s.curAngleDeg + 540) % 360) - 180;
          s.curAngleDeg += diff * 0.14;
          s.curScale += (s.targetScale - s.curScale) * 0.14;
        } else if (s.inFlight) {
          if (activePerch) {
            s.targetX = activePerch.docX - sx;
            s.targetY = Math.max(24, Math.min(vh - 28, activePerch.docY - sy));
          }
          const prevX = s.curX;
          const prevY = s.curY;
          const rawT = Math.min(1, (now - s.flightStart) / s.flightDur);
          const t = rawT * rawT * (3 - 2 * rawT);
          const env = Math.sin(rawT * Math.PI);
          const wobbleX = Math.sin(now * 0.009) * 5.5 * env;
          const wobbleY = Math.cos(now * 0.011) * 4.5 * env;

          s.curX = s.startX + (s.targetX - s.startX) * t + env * s.arcAmp * s.arcDir + wobbleX;
          s.curY = s.startY + (s.targetY - s.startY) * t - env * Math.min(32, s.arcAmp * 0.52) + wobbleY;

          // Head-first steering toward instantaneous velocity vector!
          const vx = s.curX - prevX;
          const vy = s.curY - prevY;
          if (Math.hypot(vx, vy) > 0.35) {
            const headingDeg = (Math.atan2(vy, vx) * 180) / Math.PI + 90;
            const diff = ((headingDeg - s.curAngleDeg + 540) % 360) - 180;
            s.curAngleDeg += diff * 0.22;
          }
          s.curScale = s.targetScale + env * 0.14;

          if (rawT >= 1) {
            s.inFlight = false;
            s.curX = s.targetX;
            s.curY = s.targetY;
            s.curScale = s.targetScale;
          }
        }

        const el = bfRef.current;
        if (el) {
          const isMobile = vw < 640;
          const baseSize = isMobile ? 32 : 42;
          const idleBob = s.inFlight ? 0 : Math.sin(now * 0.0028) * 1.8;
          const sinceClick = now - s.lastClickTime;
          const spin =
            sinceClick < 650
              ? Math.sin((sinceClick / 650) * Math.PI) * 360
              : 0;
          const pop =
            sinceClick < 450
              ? 1 + Math.sin((sinceClick / 450) * Math.PI) * 0.28
              : 1;

          const cx = Math.max(20, Math.min(vw - 20, s.curX));
          const cy = Math.max(18, Math.min(vh - 18, s.curY + idleBob));

          el.style.width = `${baseSize}px`;
          el.style.height = `${baseSize}px`;

          const offView = s.targetY < -40 || s.targetY > vh + 40;
          let faded = false;
          if (s.inFlight) {
            const bx0 = cx + sx - baseSize * 0.5;
            const by0 = cy + sy - baseSize * 0.5;
            const bx1 = bx0 + baseSize;
            const by1 = by0 + baseSize;
            for (let j = 0; j < textBoxes.length; j++) {
              const r = textBoxes[j];
              if (bx1 > r.left && bx0 < r.right && by1 > r.top && by0 < r.bottom) {
                faded = true;
                break;
              }
            }
          }

          const nextOpacity =
            offView && !s.inFlight
              ? "0"
              : faded
              ? String(FADE_OVER_TEXT)
              : "1";
          if (nextOpacity !== s.lastOpacity) {
            s.lastOpacity = nextOpacity;
            el.style.opacity = nextOpacity;
          }

          el.style.transform = `translate3d(${cx.toFixed(1)}px, ${cy.toFixed(1)}px, 0) translate(-50%, -50%) rotate(${(s.curAngleDeg + spin).toFixed(1)}deg) scale(${(s.curScale * pop).toFixed(3)})`;

          const resting = !s.inFlight;
          if (resting !== s.lastWasResting) {
            s.lastWasResting = resting;
            el.setAttribute("data-rest", resting ? "true" : "false");
          }
          const effectiveDark = alwaysDarkRef.current || s.curDark;
          if (effectiveDark !== s.lastWasDark) {
            s.lastWasDark = effectiveDark;
            el.setAttribute("data-dark", effectiveDark ? "true" : "false");
          }
        }

        // Trailing rose & pearl silk sparkle wake while flying
        s.trail[0].x += (s.curX - s.trail[0].x) * 0.34;
        s.trail[0].y += (s.curY - s.trail[0].y) * 0.34;
        for (let i = 1; i < TRAIL_COUNT; i++) {
          s.trail[i].x += (s.trail[i - 1].x - s.trail[i].x) * 0.3;
          s.trail[i].y += (s.trail[i - 1].y - s.trail[i].y) * 0.3;
        }
        const effectiveDark = alwaysDarkRef.current || s.curDark;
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
            i % 2 === 0 ? "#ff4d7c" : effectiveDark ? "#fff7fa" : "#1b0a12";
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
    window.addEventListener("load", measureTextBoxes, { once: true });
    document.addEventListener("visibilitychange", onVisibility);
    rafId = window.requestAnimationFrame(tick);

    return () => {
      hopTriggerRef.current = null;
      window.cancelAnimationFrame(rafId);
      window.clearTimeout(startTimer);
      window.clearTimeout(hopTimer);
      window.clearTimeout(scrollSettleTimer);
      window.clearTimeout(resizeTimer);
      window.clearTimeout(burstTimerRef.current);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onResize);
      window.removeEventListener("load", measureTextBoxes);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, []);

  const handleTap = () => {
    stateRef.current.lastClickTime = performance.now();
    setBurstKey((k) => k + 1);
    setShowBurst(true);
    window.clearTimeout(burstTimerRef.current);
    burstTimerRef.current = window.setTimeout(() => setShowBurst(false), 750);
    window.setTimeout(() => hopTriggerRef.current?.(), 160);
  };

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-30 overflow-hidden"
    >
      <svg width="0" height="0" className="absolute pointer-events-none">
        <defs>
          <radialGradient id="pkmBfRoseSingle" cx="0%" cy="50%" r="105%">
            <stop offset="0%" stopColor="#3c0e24" />
            <stop offset="46%" stopColor="#ff4d7c" />
            <stop offset="100%" stopColor="#ffe4ef" />
          </radialGradient>
        </defs>
      </svg>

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

      {/* Single interactive 3D hinged-wing PookieM butterfly */}
      <button
        ref={bfRef}
        type="button"
        tabIndex={-1}
        onClick={handleTap}
        aria-label="Playful PookieM butterfly — tap to make it fly"
        className="pkm-bf cursor-pointer border-0 bg-transparent p-0 opacity-0 focus:outline-none"
        style={{ "--bf-t": "0.19s", pointerEvents: "auto" } as React.CSSProperties}
      >
        <div className="pkm-bf-l">
          <ButterflyWing />
        </div>
        <div className="pkm-bf-r">
          <ButterflyWing />
        </div>
        <div className="pkm-bf-body">
          <ButterflyBody />
        </div>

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
