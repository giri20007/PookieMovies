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

type ButterflyPhase = "resting" | "takeoff" | "flight" | "inspect";

interface ActivePerch {
  el: HTMLElement;
  useLeft: boolean;
  scale: number;
  dark: boolean;
  docX: number;
  docY: number;
  restAngle: number;
}

const TRAIL_COUNT = 4;
const FADE_OVER_TEXT = 0.26;

function ButterflyWing() {
  return (
    <svg
      viewBox="0 0 50 100"
      width="100%"
      height="100%"
      className="overflow-visible block"
      aria-hidden="true"
    >
      <g
        fill="url(#pkmBfRoseNpc)"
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
    <svg
      viewBox="0 0 100 100"
      width="100%"
      height="100%"
      className="block overflow-visible"
      aria-hidden="true"
    >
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
 * Single autonomous NPC PookieM Rose butterfly modeled on real butterfly biomechanics:
 * - Direct physics-driven 3D wing hinges (zero CSS/JS desync)
 * - Clap-and-fling takeoff bursts alternating with open-wing momentum glides & body recoil
 * - Multi-frequency erratic flutter steering + banked asymmetric turning + landing air-brake flare
 * - Grounded resting on [data-bow-perch] top edges with zero hover-bob & contact shadow
 * - Real basking behavior (lateral folded breathing + periodic dorsal wing-fanning + head twitch)
 * - Rare hover-inspect micro-behavior before landing
 * - Desktop cursor-proximity startle & tap-to-twirl sparkle escape
 * - Auto-fades subtly when airborne over cached h1,h2,h3,p text (zero rAF layout thrash)
 */
export function StoryBow({ alwaysDark = false }: StoryBowProps) {
  const bfRef = useRef<HTMLButtonElement>(null);
  const wingLRef = useRef<HTMLDivElement>(null);
  const wingRRef = useRef<HTMLDivElement>(null);
  const shadowRef = useRef<HTMLSpanElement>(null);
  const trailRefs = useRef<(HTMLSpanElement | null)[]>([]);
  const startleTriggerRef = useRef<((far?: boolean) => void) | null>(null);
  const clickTimeRef = useRef(0);
  const burstTimerRef = useRef(0);
  const hopDelayTimerRef = useRef(0);
  const alwaysDarkRef = useRef(alwaysDark);
  alwaysDarkRef.current = alwaysDark;
  const [burstKey, setBurstKey] = useState(0);
  const [showBurst, setShowBurst] = useState(false);

  useEffect(() => {
    if (typeof window === "undefined") return;
    if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return;

    let activePerch: ActivePerch | null = null;
    let textBoxes: DocBox[] = [];
    let hopTimer = 0;
    let scrollSettleTimer = 0;
    let resizeTimer = 0;
    let paused = document.hidden;

    // NPC Physics & Biomechanics State
    let phase: ButterflyPhase = "resting";
    let phaseStart = 0;
    let initialized = false;
    let curX = -100;
    let curY = -100;
    let velX = 0;
    let velY = 0;
    let curAngleDeg = -14;
    let targetAngleDeg = -14;
    let curScale = 1;
    let targetScale = 1;
    let curDark = true;
    let altitude = 0; // 0 = grounded on perch, 1 = full airborne height

    // Wing physics state (in degrees: 0 = flat open, 82 = clapped upright)
    let wingPhase = 0;
    let leftWingDeg = 60;
    let rightWingDeg = 60;
    let wingTargetDeg = 64;
    let isGliding = false;
    let gaitSwitchAt = 0;
    let flutterSeed = Math.random() * 100;
    let willInspect = false;
    let inspectDur = 700;

    // Resting basking / head-look timers
    let nextBaskAt = 0;
    let baskEndAt = 0;
    let baskingOpen = false;
    let nextLookAt = 0;
    let lookOffsetDeg = 0;
    let lastLandAt = 0;
    let lastStartleAt = 0;

    // Interaction / caching state
    let lastOpacity = "";
    let lastShadowOp = "";
    let lastWasDark: boolean | null = null;
    let lastWasRest: boolean | null = null;
    let trail = Array.from({ length: TRAIL_COUNT }, () => ({ x: -100, y: -100 }));

    const measureTextBoxes = () => {
      const sy = window.scrollY;
      const sx = window.scrollX;
      textBoxes = Array.from(
        document.querySelectorAll<HTMLElement>("h1,h2,h3,p")
      )
        .filter((el) => !el.hasAttribute("data-bow-perch"))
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
      const padEdge = vw < 640 ? 22 : 30;
      const inset = Math.min(26, Math.max(12, r.width * 0.2));
      const rawX = useLeft ? r.left + inset : r.right - inset;
      const x = Math.max(padEdge, Math.min(vw - padEdge, rawX));
      // Sit squarely ON the top edge (slightly lower on text words so feet touch cap height)
      const isTextWord = el.tagName === "SPAN";
      const y = isTextWord ? r.top + 3 : r.top + 1;
      return { x, y, docX: x + sx, docY: y + sy };
    };

    const launchTo = (perch: ActivePerch, now: number, instant = false) => {
      activePerch = perch;
      const sy = window.scrollY;
      const sx = window.scrollX;
      const destX = perch.docX - sx;
      const destY = perch.docY - sy;
      targetScale = perch.scale;
      curDark = perch.dark;

      if (!initialized || instant) {
        curX = destX;
        curY = destY;
        velX = 0;
        velY = 0;
        curAngleDeg = perch.restAngle;
        targetAngleDeg = perch.restAngle;
        curScale = perch.scale;
        altitude = 0;
        phase = "resting";
        phaseStart = now;
        lastLandAt = now;
        baskingOpen = false;
        nextBaskAt = now + 1800 + Math.random() * 2400;
        nextLookAt = now + 1400 + Math.random() * 2200;
        leftWingDeg = 64;
        rightWingDeg = 64;
        trail.forEach((p) => {
          p.x = destX;
          p.y = destY;
        });
        initialized = true;
        return;
      }

      phase = "takeoff";
      phaseStart = now;
      flutterSeed = Math.random() * 100;
      isGliding = false;
      gaitSwitchAt = now + 520 + Math.random() * 420;
      willInspect = Math.random() < 0.24;
      inspectDur = 520 + Math.random() * 420;
      // Initial upward spring pop off the perch
      velX = (Math.random() - 0.5) * 40;
      velY = -110;
    };

    const pickRandomVisiblePerch = (
      excludeEl?: HTMLElement | null,
      preferFar = false
    ) => {
      const vw = window.innerWidth;
      const vh = window.innerHeight;
      const sy = window.scrollY;
      const sx = window.scrollX;
      const nodes = document.querySelectorAll<HTMLElement>("[data-bow-perch]");
      if (nodes.length === 0) return;

      const candidates: Array<{ perch: ActivePerch; dist: number }> = [];
      const fallback: ActivePerch[] = [];

      nodes.forEach((el) => {
        const r = el.getBoundingClientRect();
        if (r.width < 20 || r.height < 12) return;
        const visible =
          r.top >= 34 && r.top <= vh - 78 && r.right >= 34 && r.left <= vw - 34;
        if (!visible) return;

        const sideAttr = el.getAttribute("data-bow-side");
        const useLeft =
          sideAttr === "left"
            ? r.left > 26
            : sideAttr === "right"
            ? r.right > vw - 26
            : r.left < 28
            ? false
            : r.right > vw - 28
            ? true
            : Math.random() < 0.48;

        const scale = Number(el.getAttribute("data-bow-scale") || "1");
        const darkAttr = el.getAttribute("data-bow-dark");
        const dark = alwaysDarkRef.current
          ? true
          : darkAttr === "true"
          ? true
          : darkAttr === "false"
          ? false
          : r.top + sy < vh * 0.85;

        const tiltAttr = el.getAttribute("data-bow-tilt");
        const restAngle = tiltAttr
          ? Number(tiltAttr) * (useLeft ? -1 : 1)
          : useLeft
          ? -14 + (Math.random() * 8 - 4)
          : 14 + (Math.random() * 8 - 4);

        const coords = getPerchCoords(el, useLeft, vw, sy, sx);
        const perch: ActivePerch = {
          el,
          useLeft,
          scale,
          dark,
          docX: coords.docX,
          docY: coords.docY,
          restAngle,
        };

        if (el === excludeEl) {
          fallback.push(perch);
        } else {
          const dist = Math.hypot(coords.x - curX, coords.y - curY);
          candidates.push({ perch, dist });
        }
      });

      if (candidates.length === 0) {
        if (fallback.length > 0) {
          launchTo(fallback[0], performance.now(), !initialized);
        }
        return;
      }

      if (preferFar && initialized) {
        candidates.sort((a, b) => b.dist - a.dist);
        const topSlice = candidates.slice(0, Math.max(1, Math.ceil(candidates.length * 0.5)));
        const pick = topSlice[Math.floor(Math.random() * topSlice.length)];
        launchTo(pick.perch, performance.now());
      } else {
        const pick = candidates[Math.floor(Math.random() * candidates.length)];
        launchTo(pick.perch, performance.now(), !initialized);
      }
    };

    const scheduleNextHop = () => {
      window.clearTimeout(hopTimer);
      if (paused) return;
      // Realistic calmer resting interval (4.8s - 9.2s) so basking feels alive & unhurried
      hopTimer = window.setTimeout(() => {
        if (!paused && phase === "resting") {
          pickRandomVisiblePerch(activePerch?.el, false);
        }
        scheduleNextHop();
      }, 4800 + Math.random() * 4400);
    };

    startleTriggerRef.current = (far = true) => {
      lastStartleAt = performance.now();
      pickRandomVisiblePerch(activePerch?.el, far);
      scheduleNextHop();
    };

    measureTextBoxes();
    const startTimer = window.setTimeout(() => {
      measureTextBoxes();
      pickRandomVisiblePerch(null, false);
      scheduleNextHop();
    }, 280);

    const onScroll = () => {
      window.clearTimeout(scrollSettleTimer);
      scrollSettleTimer = window.setTimeout(() => {
        if (paused) return;
        const stillOnScreen =
          activePerch &&
          activePerch.docY - window.scrollY >= 30 &&
          activePerch.docY - window.scrollY <= window.innerHeight - 62;
        if (!stillOnScreen && phase === "resting") {
          pickRandomVisiblePerch(activePerch?.el, false);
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
      }, 260);
    };

    const onPointerMove = (e: PointerEvent) => {
      if (paused || e.pointerType !== "mouse" || phase !== "resting") return;
      const now = performance.now();
      if (now - lastLandAt < 1400 || now - lastStartleAt < 1700) return;
      const dist = Math.hypot(e.clientX - curX, e.clientY - curY);
      if (dist < 68) {
        lastStartleAt = now;
        pickRandomVisiblePerch(activePerch?.el, true);
        scheduleNextHop();
      }
    };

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
      }, 150);
    };

    let rafId = 0;
    let lastTime = performance.now();

    const tick = (now: number) => {
      if (paused) {
        rafId = 0;
        return;
      }

      const rawDtMs = now - lastTime;
      if (rawDtMs < 15.5) {
        rafId = window.requestAnimationFrame(tick);
        return;
      }
      const dt = Math.min(0.05, rawDtMs / 1000);
      lastTime = now;

      if (initialized) {
        const vw = window.innerWidth;
        const vh = window.innerHeight;
        const sy = window.scrollY;
        const sx = window.scrollX;

        const targetX = activePerch ? activePerch.docX - sx : curX;
        const targetY = activePerch
          ? Math.max(22, Math.min(vh - 28, activePerch.docY - sy))
          : curY;
        const restAngle = activePerch ? activePerch.restAngle : 14;

        let wingBankOffset = 0;
        let bodyRecoilY = 0;

        if (phase === "resting") {
          // Stay solidly planted on the exact perch coordinate (zero floating bob!)
          curX = targetX;
          curY = targetY;
          velX = 0;
          velY = 0;
          altitude += (0 - altitude) * Math.min(1, dt * 8);

          // Real Nymphalid basking cycle: lateral folded breathing + periodic dorsal sun-fanning
          if (!baskingOpen && now >= nextBaskAt) {
            baskingOpen = true;
            baskEndAt = now + 550 + Math.random() * 1100;
          } else if (baskingOpen && now >= baskEndAt) {
            baskingOpen = false;
            nextBaskAt = now + 2200 + Math.random() * 3400;
          }

          const breathe = Math.sin(now * 0.0021) * 3.5;
          wingTargetDeg = baskingOpen ? 16 + breathe * 0.8 : 66 + breathe;
          const wingLerp = Math.min(1, dt * (baskingOpen ? 3.8 : 2.6));
          leftWingDeg += (wingTargetDeg - leftWingDeg) * wingLerp;
          rightWingDeg += (wingTargetDeg - rightWingDeg) * wingLerp;

          // Subtle inquisitive head/body angle shift every couple seconds
          if (now >= nextLookAt) {
            lookOffsetDeg = (Math.random() - 0.5) * 16;
            nextLookAt = now + 1800 + Math.random() * 2600;
          }
          targetAngleDeg = restAngle + lookOffsetDeg;
          const aDiff = ((targetAngleDeg - curAngleDeg + 540) % 360) - 180;
          curAngleDeg += aDiff * Math.min(1, dt * 4.5);
          curScale += (targetScale - curScale) * Math.min(1, dt * 6);
        } else if (phase === "takeoff") {
          // Brief clap-and-fling propulsion burst off the edge
          const elapsed = now - phaseStart;
          const p = Math.min(1, elapsed / 180);
          altitude = Math.min(1, p * 0.65);

          // First half slams wings up (clap), second half snaps down (fling)
          const clapDeg = p < 0.42 ? 84 : 4 + (1 - p) * 20;
          leftWingDeg += (clapDeg - leftWingDeg) * Math.min(1, dt * 24);
          rightWingDeg += (clapDeg - rightWingDeg) * Math.min(1, dt * 24);

          const dx = targetX - curX;
          velX += Math.sign(dx || 1) * 220 * dt;
          velY += -90 * dt;
          curX += velX * dt;
          curY += velY * dt;

          const hdg = (Math.atan2(velY, velX) * 180) / Math.PI + 90;
          const diff = ((hdg - curAngleDeg + 540) % 360) - 180;
          curAngleDeg += diff * Math.min(1, dt * 10);

          if (elapsed >= 180) {
            phase = "flight";
            phaseStart = now;
          }
        } else if (phase === "flight") {
          const dx = targetX - curX;
          const dy = targetY - curY;
          const dist = Math.hypot(dx, dy);

          // Alternate vigorous clap-and-fling flap bursts with short momentum glides
          if (now >= gaitSwitchAt) {
            if (!isGliding && dist > 115 && Math.random() < 0.48) {
              isGliding = true;
              gaitSwitchAt = now + 260 + Math.random() * 240;
            } else {
              isGliding = false;
              gaitSwitchAt = now + 480 + Math.random() * 480;
            }
          }

          // Multi-frequency organic flutter noise (anti-predator erratic weave)
          const tSec = now * 0.001 + flutterSeed;
          const noiseX =
            Math.sin(tSec * 5.7) * 90 + Math.cos(tSec * 11.3) * 42;
          const noiseY =
            Math.cos(tSec * 6.4) * 78 + Math.sin(tSec * 13.1) * 34;

          const braking = dist < 90;
          const targetSpeed = braking
            ? Math.max(44, dist * 1.8)
            : isGliding
            ? 145
            : 215;

          const dirX = dist > 1 ? dx / dist : 0;
          const dirY = dist > 1 ? dy / dist : 0;
          const erraticScale = braking ? dist / 90 : 1;

          const desVx = dirX * targetSpeed + noiseX * erraticScale * 0.55;
          const desVy =
            dirY * targetSpeed +
            noiseY * erraticScale * 0.55 +
            (isGliding && !braking ? 28 : 0);

          const steerRate = braking ? 9.5 : 5.2;
          const prevHeading = Math.atan2(velY, velX);
          velX += (desVx - velX) * Math.min(1, dt * steerRate);
          velY += (desVy - velY) * Math.min(1, dt * steerRate);

          // Coupled wingbeat physics & body recoil (Newton's 3rd law)
          if (isGliding && !braking) {
            const glideDeg = 18 + Math.sin(now * 0.006) * 4;
            leftWingDeg += (glideDeg - leftWingDeg) * Math.min(1, dt * 10);
            rightWingDeg += (glideDeg - rightWingDeg) * Math.min(1, dt * 10);
          } else {
            const beatFreq = braking ? 7.4 : 6.1;
            wingPhase += dt * Math.PI * 2 * beatFreq;
            const s = Math.sin(wingPhase);
            // Slight asymmetric cupping & brisk upstroke clap
            const stroke = s > 0 ? Math.pow(s, 0.78) : -Math.pow(-s, 1.15);
            const targetW = braking
              ? 30 + stroke * 28 // air-brake flare
              : 42 + stroke * 40; // deep clap-and-fling stroke
            leftWingDeg = Math.max(-4, Math.min(84, targetW));
            rightWingDeg = Math.max(-4, Math.min(84, targetW));
            // Subtle body lift bump at downstroke peak
            bodyRecoilY = -Math.cos(wingPhase) * (braking ? 1.6 : 2.8);
          }

          curX += velX * dt;
          curY += velY * dt + bodyRecoilY * dt * 18;
          altitude = Math.min(1, Math.max(0.15, dist / 140));

          const curHeading = Math.atan2(velY, velX);
          const turnRate = ((curHeading - prevHeading + Math.PI * 3) % (Math.PI * 2)) - Math.PI;
          wingBankOffset = Math.max(-14, Math.min(14, turnRate * 48));

          // Pitch upright to landing angle when close, head-first otherwise
          if (braking && dist < 50) {
            const diff = ((restAngle - curAngleDeg + 540) % 360) - 180;
            curAngleDeg += diff * Math.min(1, dt * 9);
          } else if (Math.hypot(velX, velY) > 12) {
            const hdgDeg = (curHeading * 180) / Math.PI + 90;
            const diff = ((hdgDeg - curAngleDeg + 540) % 360) - 180;
            curAngleDeg += diff * Math.min(1, dt * 8.5);
          }

          curScale += (targetScale * (1 + altitude * 0.14) - curScale) * Math.min(1, dt * 6);

          if (dist < 14) {
            if (willInspect) {
              willInspect = false;
              phase = "inspect";
              phaseStart = now;
            } else {
              phase = "resting";
              phaseStart = now;
              lastLandAt = now;
              baskingOpen = true; // brief dorsal flare on touchdown like a real butterfly
              baskEndAt = now + 420 + Math.random() * 520;
              nextBaskAt = now + 2600 + Math.random() * 3200;
              nextLookAt = now + 1500 + Math.random() * 2400;
              lookOffsetDeg = 0;
              curX = targetX;
              curY = targetY;
              velX = 0;
              velY = 0;
            }
          }
        } else if (phase === "inspect") {
          // Hover right above the edge inspecting before setting feet down
          const elapsed = now - phaseStart;
          const p = Math.min(1, elapsed / inspectDur);
          const settle = p * p;
          const hoverX = targetX + Math.sin(now * 0.011) * 9 * (1 - settle);
          const hoverY = targetY - 22 * (1 - settle) + Math.cos(now * 0.013) * 4 * (1 - settle);
          curX += (hoverX - curX) * Math.min(1, dt * 9);
          curY += (hoverY - curY) * Math.min(1, dt * 9);
          altitude = 0.25 * (1 - settle);

          wingPhase += dt * Math.PI * 2 * 6.8;
          const w = 36 + Math.sin(wingPhase) * 32;
          leftWingDeg = w;
          rightWingDeg = w;

          const diff = ((restAngle - curAngleDeg + 540) % 360) - 180;
          curAngleDeg += diff * Math.min(1, dt * 8);

          if (elapsed >= inspectDur) {
            phase = "resting";
            phaseStart = now;
            lastLandAt = now;
            baskingOpen = true;
            baskEndAt = now + 380 + Math.random() * 480;
            nextBaskAt = now + 2800 + Math.random() * 3200;
            nextLookAt = now + 1600 + Math.random() * 2400;
            lookOffsetDeg = 0;
            curX = targetX;
            curY = targetY;
            velX = 0;
            velY = 0;
          }
        }

        // Apply transforms directly to wings & butterfly (zero React re-renders)
        const el = bfRef.current;
        const wL = wingLRef.current;
        const wR = wingRRef.current;
        const sh = shadowRef.current;
        const isMobile = vw < 640;
        const baseSize = isMobile ? 32 : 42;
        const airborne = phase !== "resting";

        const sinceClick = now - clickTimeRef.current;
        const spin =
          sinceClick < 620
            ? Math.sin((sinceClick / 620) * Math.PI) * 360
            : 0;
        const pop =
          sinceClick < 420
            ? 1 + Math.sin((sinceClick / 420) * Math.PI) * 0.26
            : 1;

        const cx = Math.max(18, Math.min(vw - 18, curX));
        const cy = Math.max(16, Math.min(vh - 16, curY));

        if (el) {
          el.style.width = `${baseSize}px`;
          el.style.height = `${baseSize}px`;

          const offView = targetY < -36 || targetY > vh + 36;
          let faded = false;
          if (airborne) {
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
            offView && !airborne ? "0" : faded ? String(FADE_OVER_TEXT) : "1";
          if (nextOpacity !== lastOpacity) {
            lastOpacity = nextOpacity;
            el.style.opacity = nextOpacity;
          }

          // Anchor at thorax/feet center so resting contact sits squarely on the border
          el.style.transform = `translate3d(${cx.toFixed(1)}px, ${cy.toFixed(
            1
          )}px, 0) translate(-50%, -56%) rotate(${(curAngleDeg + spin).toFixed(
            1
          )}deg) scale(${(curScale * pop).toFixed(3)})`;

          const effectiveDark = alwaysDarkRef.current || curDark;
          if (effectiveDark !== lastWasDark) {
            lastWasDark = effectiveDark;
            el.setAttribute("data-dark", effectiveDark ? "true" : "false");
          }
          const resting = !airborne;
          if (resting !== lastWasRest) {
            lastWasRest = resting;
            el.setAttribute("data-rest", resting ? "true" : "false");
          }
        }

        if (wL && wR) {
          const finalL = Math.max(-6, Math.min(84, leftWingDeg + wingBankOffset));
          const finalR = Math.max(-6, Math.min(84, rightWingDeg - wingBankOffset));
          const cupL = airborne && !isGliding ? 1 - Math.abs(finalL) / 520 : 1;
          const cupR = airborne && !isGliding ? 1 - Math.abs(finalR) / 520 : 1;
          wL.style.transform = `rotateY(${finalL.toFixed(1)}deg) scaleX(${cupL.toFixed(3)})`;
          wR.style.transform = `rotateY(${(-finalR).toFixed(1)}deg) scaleX(${cupR.toFixed(3)})`;
        }

        // Depth-coupled ground/contact shadow (tight when seated, offset & softer in air)
        if (sh) {
          const offView = targetY < -36 || targetY > vh + 36;
          const shW = baseSize * (0.46 + altitude * 0.42) * curScale;
          const shH = baseSize * (0.16 + altitude * 0.16) * curScale;
          const shX = cx + altitude * 12;
          const shY = cy + 4 + altitude * 20;
          const shOp =
            offView && !airborne
              ? "0"
              : (0.42 - altitude * 0.24).toFixed(2);
          sh.style.width = `${shW.toFixed(1)}px`;
          sh.style.height = `${shH.toFixed(1)}px`;
          sh.style.transform = `translate3d(${shX.toFixed(1)}px, ${shY.toFixed(
            1
          )}px, 0) translate(-50%, -50%)`;
          if (shOp !== lastShadowOp) {
            lastShadowOp = shOp;
            sh.style.opacity = shOp;
          }
        }

        // Subtle fading silk sparkle wake strictly while flying
        trail[0].x += (cx - trail[0].x) * 0.36;
        trail[0].y += (cy - trail[0].y) * 0.36;
        for (let i = 1; i < TRAIL_COUNT; i++) {
          trail[i].x += (trail[i - 1].x - trail[i].x) * 0.3;
          trail[i].y += (trail[i - 1].y - trail[i].y) * 0.3;
        }
        const effectiveDark = alwaysDarkRef.current || curDark;
        for (let i = 0; i < TRAIL_COUNT; i++) {
          const dot = trailRefs.current[i];
          if (!dot) continue;
          if (!airborne || phase === "inspect") {
            if (dot.style.opacity !== "0") dot.style.opacity = "0";
            continue;
          }
          const alpha = (0.58 - i * 0.13) * Math.min(1, altitude + 0.35);
          const sz = Math.max(0.36, 0.9 - i * 0.16);
          dot.style.opacity = alpha.toFixed(2);
          dot.style.transform = `translate3d(${trail[i].x.toFixed(
            1
          )}px, ${trail[i].y.toFixed(1)}px, 0) translate(-50%, -50%) scale(${sz.toFixed(
            2
          )})`;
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
    window.addEventListener("pointermove", onPointerMove, { passive: true });
    window.addEventListener("load", measureTextBoxes, { once: true });
    document.addEventListener("visibilitychange", onVisibility);
    rafId = window.requestAnimationFrame(tick);

    return () => {
      startleTriggerRef.current = null;
      window.cancelAnimationFrame(rafId);
      window.clearTimeout(startTimer);
      window.clearTimeout(hopTimer);
      window.clearTimeout(scrollSettleTimer);
      window.clearTimeout(resizeTimer);
      window.clearTimeout(burstTimerRef.current);
      window.clearTimeout(hopDelayTimerRef.current);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onResize);
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("load", measureTextBoxes);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, []);

  const handleTap = () => {
    clickTimeRef.current = performance.now();
    setBurstKey((k) => k + 1);
    setShowBurst(true);
    window.clearTimeout(burstTimerRef.current);
    burstTimerRef.current = window.setTimeout(() => setShowBurst(false), 720);
    window.clearTimeout(hopDelayTimerRef.current);
    hopDelayTimerRef.current = window.setTimeout(
      () => startleTriggerRef.current?.(true),
      110
    );
  };

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-30 overflow-hidden"
    >
      <svg width="0" height="0" className="absolute pointer-events-none">
        <defs>
          <radialGradient id="pkmBfRoseNpc" cx="0%" cy="50%" r="105%">
            <stop offset="0%" stopColor="#3c0e24" />
            <stop offset="46%" stopColor="#ff4d7c" />
            <stop offset="100%" stopColor="#ffe4ef" />
          </radialGradient>
        </defs>
      </svg>

      {/* Depth-coupled ground contact / flight shadow */}
      <span ref={shadowRef} className="pkm-bf-shadow opacity-0" />

      {/* Subtle fading silk sparkle wake strictly while airborne */}
      {Array.from({ length: TRAIL_COUNT }).map((_, i) => (
        <span
          key={i}
          ref={(el) => {
            trailRefs.current[i] = el;
          }}
          className="fixed left-0 top-0 h-1.5 w-1.5 rounded-full opacity-0"
          style={{ willChange: "transform, opacity" }}
        />
      ))}

      {/* Single autonomous 3D NPC PookieM butterfly */}
      <button
        ref={bfRef}
        type="button"
        tabIndex={-1}
        onClick={handleTap}
        aria-label="Playful PookieM butterfly — tap to make it fly"
        className="pkm-bf cursor-pointer border-0 bg-transparent p-0 opacity-0 focus:outline-none"
        style={{ pointerEvents: "auto", transition: "opacity 0.35s ease" }}
      >
        <div
          ref={wingLRef}
          className="pkm-bf-l"
          style={{ animation: "none", willChange: "transform" }}
        >
          <ButterflyWing />
        </div>
        <div
          ref={wingRRef}
          className="pkm-bf-r"
          style={{ animation: "none", willChange: "transform" }}
        >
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
