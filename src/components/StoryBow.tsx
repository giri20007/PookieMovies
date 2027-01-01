"use client";

import React, { useEffect, useRef } from "react";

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

interface Butterfly {
  x: number;
  y: number;
  angle: number;
  speed: number;
  size: number;
  goalX: number;
  goalY: number;
  restUntil: number;
  nextRestAt: number;
  restDocX: number | null;
  restDocY: number | null;
  lastDark: boolean;
  gradId: string;
  flapDur: number;
  resting: boolean;
  faded: boolean;
  phase: number;
}

const FADE_OVER_TEXT = 0.22;

function ButterflyWing({ gradId }: { gradId: string }) {
  return (
    <svg
      viewBox="0 0 50 100"
      width="100%"
      height="100%"
      className="overflow-visible block"
    >
      <g
        fill={`url(#${gradId})`}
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
 * 3D hinged-wing PookieM butterfly flock:
 * - True perspective rotateY() flapping wings with veined rose/blush/pearl gradients & gold antennae
 * - Head-first curved steering using atan2(dy, dx) + gentle sinusoidal bob
 * - Automatically fades over headlines & paragraphs using CACHED document-space rects (zero rAF layout thrashing)
 * - Occasionally rests on visible [data-bow-perch] corners with slow resting wing-breathing
 * - 2 butterflies on mobile, 3 on desktop; <=60fps paced, pauses on hidden tab, respects prefers-reduced-motion
 */
export function StoryBow({ alwaysDark = false }: StoryBowProps) {
  const refs = useRef<(HTMLDivElement | null)[]>([]);
  const alwaysDarkRef = useRef(alwaysDark);
  alwaysDarkRef.current = alwaysDark;

  useEffect(() => {
    if (typeof window === "undefined") return;
    if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return;

    const isMobileInit = window.innerWidth < 640;
    const count = isMobileInit ? 2 : 3;
    const minSize = isMobileInit ? 24 : 28;
    const maxSize = isMobileInit ? 34 : 44;
    const rand = (a: number, b: number) => a + Math.random() * (b - a);
    const randomSpot = () => ({
      x: rand(24, Math.max(60, window.innerWidth - maxSize - 24)),
      y: rand(44, Math.max(120, window.innerHeight - maxSize - 44)),
    });

    const grads = ["pkmBfRose", "pkmBfBlush", "pkmBfBerry"];
    const now0 = performance.now();

    const flock: Butterfly[] = Array.from({ length: count }, (_, i) => {
      const size = rand(minSize, maxSize);
      const goal = randomSpot();
      return {
        x: rand(20, Math.max(80, window.innerWidth - size - 20)),
        y: (window.innerHeight * (i + 0.5)) / count,
        angle: rand(0, Math.PI * 2),
        speed: rand(0.75, 1.32),
        size,
        goalX: goal.x,
        goalY: goal.y,
        restUntil: 0,
        nextRestAt: now0 + rand(3500, 7500) + i * 2400,
        restDocX: null,
        restDocY: null,
        lastDark: true,
        gradId: grads[i % grads.length],
        flapDur: rand(0.16, 0.25),
        resting: false,
        faded: false,
        phase: rand(0, Math.PI * 2),
      };
    });

    // Apply initial sizes and independent wingbeat tempos directly to DOM nodes
    flock.forEach((b, i) => {
      const el = refs.current[i];
      if (!el) return;
      el.style.width = `${b.size.toFixed(1)}px`;
      el.style.height = `${b.size.toFixed(1)}px`;
      el.style.setProperty("--bf-t", `${b.flapDur.toFixed(3)}s`);
      el.style.opacity = "1";
    });

    // Cache text bounding boxes + perch corners in document space (NO getBoundingClientRect inside rAF!)
    let textBoxes: DocBox[] = [];
    let perchPts: { docX: number; docY: number }[] = [];

    const measure = () => {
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

      perchPts = Array.from(
        document.querySelectorAll<HTMLElement>("[data-bow-perch]")
      )
        .map((el) => {
          const r = el.getBoundingClientRect();
          if (r.width < 24 || r.height < 16) return null;
          const side = el.getAttribute("data-bow-side");
          const useLeft = side === "left" || (side !== "right" && Math.random() < 0.5);
          return {
            docX: (useLeft ? r.left + 12 : r.right - 12) + sx,
            docY: r.top + 4 + sy,
          };
        })
        .filter((p): p is { docX: number; docY: number } => Boolean(p));
    };

    measure();
    const settleA = window.setTimeout(measure, 450);
    const settleB = window.setTimeout(measure, 1500);

    let resizeTimer = 0;
    const onResize = () => {
      window.clearTimeout(resizeTimer);
      resizeTimer = window.setTimeout(measure, 150);
    };

    const pickPerchInView = (sy: number, vh: number, vw: number) => {
      const visible = perchPts.filter(
        (p) =>
          p.docY - sy >= 48 &&
          p.docY - sy <= vh - 80 &&
          p.docX >= 28 &&
          p.docX <= vw - 28
      );
      if (visible.length === 0) return null;
      const pick = visible[Math.floor(Math.random() * visible.length)];
      return {
        x: pick.docX - maxSize * 0.5,
        y: pick.docY - sy - maxSize * 0.5,
        docX: pick.docX - maxSize * 0.5,
        docY: pick.docY - maxSize * 0.5,
      };
    };

    let rafId = 0;
    let lastTime = performance.now();
    let paused = document.hidden;

    const tick = (now: number) => {
      if (paused) {
        rafId = 0;
        return;
      }

      const elapsed = now - lastTime;
      if (elapsed < 15.5) {
        rafId = window.requestAnimationFrame(tick);
        return;
      }
      const dt = Math.min(elapsed / 16.666, 2.5);
      lastTime = now;

      const sy = window.scrollY;
      const sx = window.scrollX;
      const vw = window.innerWidth;
      const vh = window.innerHeight;

      for (let i = 0; i < flock.length; i++) {
        const b = flock[i];
        const el = refs.current[i];
        if (!el) continue;

        if (b.resting) {
          if (b.restDocX !== null && b.restDocY !== null) {
            b.x = b.restDocX - sx;
            b.y = b.restDocY - sy;
          }
          if (now >= b.restUntil || b.y < -40 || b.y > vh + 40) {
            b.resting = false;
            b.restDocX = null;
            b.restDocY = null;
            const g = randomSpot();
            b.goalX = g.x;
            b.goalY = g.y;
            b.nextRestAt = now + rand(4800, 9000);
            el.setAttribute("data-rest", "false");
          }
        } else {
          if (b.restDocX !== null && b.restDocY !== null) {
            b.goalX = b.restDocX - sx;
            b.goalY = b.restDocY - sy;
          }
          const dx = b.goalX - b.x;
          const dy = b.goalY - b.y;
          const dist = Math.hypot(dx, dy);

          if (dist < 42) {
            if (b.restDocX !== null && b.restDocY !== null) {
              b.resting = true;
              b.restUntil = now + rand(2400, 4200);
              el.setAttribute("data-rest", "true");
            } else {
              const g = randomSpot();
              b.goalX = g.x;
              b.goalY = g.y;
            }
          } else if (now >= b.nextRestAt && i === 0 && b.restDocX === null) {
            const perch = pickPerchInView(sy, vh, vw);
            if (perch) {
              b.goalX = perch.x;
              b.goalY = perch.y;
              b.restDocX = perch.docX;
              b.restDocY = perch.docY;
            } else {
              b.nextRestAt = now + 2600;
            }
          } else if (b.restDocX === null && Math.random() < 0.004) {
            const g = randomSpot();
            b.goalX = g.x;
            b.goalY = g.y;
          }

          const turn = Math.atan2(dy, dx) - b.angle;
          b.angle += Math.atan2(Math.sin(turn), Math.cos(turn)) * 0.036 * dt;
          b.x += Math.cos(b.angle) * b.speed * dt;
          b.y +=
            (Math.sin(b.angle) * b.speed +
              Math.sin(now * 0.0075 + b.phase) * 0.65) *
            dt;

          // Keep softly inside viewport bounds
          if (b.x < -10) b.angle = rand(-0.6, 0.6);
          if (b.x > vw - b.size + 10) b.angle = Math.PI + rand(-0.6, 0.6);
          if (b.y < 8) b.angle = Math.PI / 2 + rand(-0.6, 0.6);
          if (b.y > vh - b.size - 8) b.angle = -Math.PI / 2 + rand(-0.6, 0.6);
        }

        const rotDeg = ((b.angle + Math.PI / 2) * 180) / Math.PI;
        el.style.transform = `translate3d(${b.x.toFixed(1)}px, ${b.y.toFixed(1)}px, 0) rotate(${rotDeg.toFixed(1)}deg)`;

        // Auto-fade gently over headlines & body text (pure arithmetic against cached rects!)
        const bx0 = b.x + sx;
        const bx1 = bx0 + b.size;
        const by0 = b.y + sy;
        const by1 = by0 + b.size;
        let overText = false;
        if (!b.resting) {
          for (let j = 0; j < textBoxes.length; j++) {
            const r = textBoxes[j];
            if (bx1 > r.left && bx0 < r.right && by1 > r.top && by0 < r.bottom) {
              overText = true;
              break;
            }
          }
        }
        if (overText !== b.faded) {
          b.faded = overText;
          el.style.opacity = overText ? String(FADE_OVER_TEXT) : "1";
        }

        // Glow softly on Berry dark mode or rosy upper sky of Fade light mode
        const darkZone = alwaysDarkRef.current || sy + b.y < vh * 0.85;
        if (darkZone !== b.lastDark) {
          b.lastDark = darkZone;
          el.setAttribute("data-dark", darkZone ? "true" : "false");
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

    window.addEventListener("resize", onResize, { passive: true });
    window.addEventListener("load", measure, { once: true });
    document.addEventListener("visibilitychange", onVisibility);
    rafId = window.requestAnimationFrame(tick);

    return () => {
      window.cancelAnimationFrame(rafId);
      window.clearTimeout(settleA);
      window.clearTimeout(settleB);
      window.clearTimeout(resizeTimer);
      window.removeEventListener("resize", onResize);
      window.removeEventListener("load", measure);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, []);

  return (
    <div aria-hidden="true" className="pointer-events-none fixed inset-0 z-30">
      {/* Shared PookieM Rose / Blush / Berry wing gradients */}
      <svg width="0" height="0" className="absolute pointer-events-none">
        <defs>
          <radialGradient id="pkmBfRose" cx="0%" cy="50%" r="105%">
            <stop offset="0%" stopColor="#3c0e24" />
            <stop offset="46%" stopColor="#ff4d7c" />
            <stop offset="100%" stopColor="#ffe4ef" />
          </radialGradient>
          <radialGradient id="pkmBfBlush" cx="0%" cy="50%" r="105%">
            <stop offset="0%" stopColor="#5d1a38" />
            <stop offset="48%" stopColor="#ff85aa" />
            <stop offset="100%" stopColor="#fff7fa" />
          </radialGradient>
          <radialGradient id="pkmBfBerry" cx="0%" cy="50%" r="105%">
            <stop offset="0%" stopColor="#260816" />
            <stop offset="50%" stopColor="#e63067" />
            <stop offset="100%" stopColor="#ffd1e2" />
          </radialGradient>
        </defs>
      </svg>

      {/* Up to 3 butterflies (CSS hides 3rd on mobile automatically via initial count) */}
      {["pkmBfRose", "pkmBfBlush", "pkmBfBerry"].map((gradId, i) => (
        <div
          key={gradId}
          ref={(el) => {
            refs.current[i] = el;
          }}
          className="pkm-bf"
          style={{ opacity: 0 }}
        >
          <div className="pkm-bf-l">
            <ButterflyWing gradId={gradId} />
          </div>
          <div className="pkm-bf-r">
            <ButterflyWing gradId={gradId} />
          </div>
          <div className="pkm-bf-body">
            <ButterflyBody />
          </div>
        </div>
      ))}
    </div>
  );
}
