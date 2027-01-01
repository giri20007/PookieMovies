"use client";

import React, { useEffect, useRef } from "react";
import { PookieBowSvg } from "./PookieBowSvg";

interface StoryBowProps {
  heroAnchorRef?: React.RefObject<HTMLSpanElement>;
  footerAnchorRef?: React.RefObject<HTMLSpanElement>;
  alwaysDark?: boolean;
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

function findAnchor(
  kind: "hero" | "footer",
  primaryRef?: React.RefObject<HTMLSpanElement>
): HTMLElement | null {
  const primary = primaryRef?.current;
  if (primary && primary.getBoundingClientRect().width > 0) return primary;
  const selector =
    kind === "hero"
      ? '[data-bow-hero-anchor="true"]'
      : '[data-bow-footer-anchor="true"]';
  const els = document.querySelectorAll<HTMLElement>(selector);
  for (let i = 0; i < els.length; i++) {
    if (els[i].getBoundingClientRect().width > 0) return els[i];
  }
  return primary || els[0] || null;
}

/**
 * Exact same butterfly visual (PookieBowSvg) and movement/perching logic
 * as the main app's TravelingBow:
 * - Starts anchored on the hero PookieM "M" letter
 * - Smoothly lifts off when scrolling and follows the exact curved sway flight path
 * - Perches 420ms after scroll stops on the nearest visible [data-bow-perch] corner
 * - Uses identical exponential spring easing, gentle landing flutter, rest rotation (18deg / ±20deg),
 *   and is-flying / is-perched 3D CSS wing-flap states
 * - Lands cleanly on the footer PookieM "M" letter
 * - Stops rAF completely once settled (zero idle CPU overhead)
 */
export function StoryBow({
  heroAnchorRef,
  footerAnchorRef,
}: StoryBowProps) {
  const bowRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const bow = bowRef.current;
    if (!bow) return;

    const prefersReduced =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    let rafId = 0;
    let idleTimer = 0;
    let lastFrameTime = 0;
    let initialized = false;

    const restRot = 18;
    const cur = { x: 0, y: 0, rot: restRot, scale: 1 };
    let perchTarget: {
      el: HTMLElement;
      useLeft: boolean;
      fromHoriz?: boolean;
    } | null = null;
    let perchSettled = false;
    let currentInFlightZone = false;
    let horizFlight: {
      scroller: HTMLElement;
      targetX: number;
      tilt: number;
      until: number;
    } | null = null;
    const lastScrollLeftMap = new WeakMap<HTMLElement, number>();

    const getRouteTarget = (now: number) => {
      const heroEl = findAnchor("hero", heroAnchorRef);
      const footerEl = findAnchor("footer", footerAnchorRef);
      if (!heroEl || !footerEl) return null;

      const vh = window.innerHeight;
      const vw = window.innerWidth;
      const heroRect = heroEl.getBoundingClientRect();
      const footerRect = footerEl.getBoundingClientRect();

      const heroX = heroRect.left + heroRect.width / 2;
      const heroY = heroRect.top + heroRect.height / 2;
      const footerX = footerRect.left + footerRect.width / 2;
      const footerY = footerRect.top + footerRect.height / 2;

      const heroScale = Math.max(0.78, heroRect.width / 26);
      const footerScale = Math.max(1.25, footerRect.width / 26);

      const scrollY = window.scrollY || 0;
      const docHeight = document.documentElement.scrollHeight;
      const maxScroll = Math.max(1, docHeight - vh);
      const scrollPct = Math.max(0, Math.min(1, scrollY / maxScroll));
      const remainingBottom = Math.max(0, maxScroll - scrollY);

      const canScrollMeaningfully = maxScroll > 80;
      const detachEnd = Math.min(120, Math.max(48, maxScroll * 0.45));
      const detachT = canScrollMeaningfully
        ? smoothstep(8, detachEnd, scrollY)
        : 0;
      const byFooterPos = smoothstep(vh + 10, vh - 110, footerY);
      const byBottomDist = smoothstep(210, 40, remainingBottom);
      const landGate = canScrollMeaningfully
        ? smoothstep(14, Math.min(96, detachEnd), scrollY)
        : 0;
      const landT = canScrollMeaningfully
        ? Math.max(byFooterPos, byBottomDist) * landGate
        : 0;

      const isAtHero = detachT <= 0.02;
      const isAtFooter = landT >= 0.98;
      const inFlightZone = detachT > 0.12 && landT < 0.88;

      if (perchTarget && (inFlightZone || perchTarget.fromHoriz)) {
        const cardRect = perchTarget.el.getBoundingClientRect();
        if (
          cardRect.width > 20 &&
          cardRect.bottom > 40 &&
          cardRect.top < vh &&
          cardRect.right > 32 &&
          cardRect.left < vw - 32
        ) {
          const safeUseLeft =
            cardRect.left < 28
              ? false
              : cardRect.right > vw - 28
              ? true
              : perchTarget.useLeft;
          const tx = safeUseLeft ? cardRect.left + 12 : cardRect.right - 12;
          const ty = cardRect.top + 4;
          const trot = safeUseLeft ? -20 : 20;
          return {
            x: tx,
            y: ty,
            rot: trot,
            scale: heroScale * 0.96,
            isAtHero: false,
            isAtFooter: false,
            inFlightZone: true,
            isPerching: true,
          };
        }
        perchTarget = null;
      }

      if (horizFlight && now < horizFlight.until) {
        const sRect = horizFlight.scroller.getBoundingClientRect();
        if (sRect.width > 40 && sRect.bottom > 60 && sRect.top < vh - 40) {
          const hoverY =
            Math.max(76, Math.min(vh - 96, sRect.top + 14)) +
            Math.cos(now * 0.007) * 5;
          const hoverX = horizFlight.targetX + Math.sin(now * 0.006) * 6;
          return {
            x: hoverX,
            y: hoverY,
            rot: horizFlight.tilt,
            scale: heroScale * 1.18,
            isAtHero: false,
            isAtFooter: false,
            inFlightZone: true,
            isPerching: false,
          };
        }
        horizFlight = null;
      }

      const flightWeight = detachT * (1 - landT);
      const swayX =
        Math.sin(scrollPct * Math.PI * 3.5) * Math.min(vw * 0.28, 220);
      const flutterY = Math.cos(scrollPct * Math.PI * 7) * 14;
      const liveWobbleX = Math.sin(now * 0.0045) * 8 * flightWeight;
      const liveWobbleY = Math.cos(now * 0.0062) * 7 * flightWeight;

      const floatX = vw * 0.5 + swayX + liveWobbleX;
      const floatY = lerp(vh * 0.25, vh * 0.56, scrollPct) + flutterY + liveWobbleY;

      const bankTilt =
        Math.cos(scrollPct * Math.PI * 3.5) * 24 + Math.sin(now * 0.005) * 6;
      const floatScale =
        heroScale * (1.24 + Math.sin(scrollPct * Math.PI) * 0.15);

      const midX = lerp(heroX, floatX, detachT);
      const midY = lerp(heroY, floatY, detachT);
      const midRot = lerp(restRot, bankTilt, detachT);
      const midScale = lerp(heroScale, floatScale, detachT);

      return {
        x: lerp(midX, footerX, landT),
        y: lerp(midY, footerY, landT),
        rot: lerp(midRot, restRot, landT),
        scale: lerp(midScale, footerScale, landT),
        isAtHero,
        isAtFooter,
        inFlightZone,
        isPerching: false,
      };
    };

    const pickNearestPerch = (preferredScroller?: HTMLElement) => {
      if (prefersReduced) return;
      const target = getRouteTarget(performance.now());
      const fromHoriz = Boolean(preferredScroller);
      if (!target || (!target.inFlightZone && !fromHoriz)) return;

      const vh = window.innerHeight;
      const vw = window.innerWidth;
      const scopeRoot: ParentNode = preferredScroller || document;
      const nodes = scopeRoot.querySelectorAll<HTMLElement>("[data-bow-perch]");
      if (nodes.length === 0) return;

      let bestDist = Infinity;
      let chosen: {
        el: HTMLElement;
        useLeft: boolean;
        fromHoriz?: boolean;
      } | null = null;

      nodes.forEach((node) => {
        const rect = node.getBoundingClientRect();
        if (
          rect.width < 40 ||
          rect.top < 76 ||
          rect.top > vh - 130 ||
          rect.right < 56 ||
          rect.left > vw - 56
        ) {
          return;
        }

        const useLeft =
          rect.left < 28
            ? false
            : rect.right > vw - 28
            ? true
            : rect.left > vw * 0.45;
        const tx = useLeft ? rect.left + 12 : rect.right - 12;
        const ty = rect.top + 4;
        const dx = tx - cur.x;
        const dy = ty - cur.y;
        const dist = dx * dx + dy * dy;

        if (dist < bestDist) {
          bestDist = dist;
          chosen = { el: node, useLeft, fromHoriz };
        }
      });

      if (chosen) {
        horizFlight = null;
        perchTarget = chosen;
        perchSettled = false;
        ensureLoop();
      }
    };

    const tick = (now: number) => {
      rafId = 0;
      if (!bow) return;

      const target = getRouteTarget(now);
      if (!target) return;
      currentInFlightZone = target.inFlightZone;

      if (prefersReduced) {
        bow.classList.remove("is-flying", "is-perched");
        bow.style.opacity = "1";
        bow.style.transform = `translate3d(${target.x.toFixed(1)}px, ${target.y.toFixed(
          1
        )}px, 0) translate(-50%, -50%) rotate(${target.rot.toFixed(
          2
        )}deg) scale(${target.scale.toFixed(3)})`;
        return;
      }

      if (!initialized) {
        cur.x = target.x;
        cur.y = target.y;
        cur.rot = target.rot;
        cur.scale = target.scale;
        initialized = true;
        lastFrameTime = now;
      }

      const dt = Math.min(0.05, Math.max(0.001, (now - lastFrameTime) / 1000));
      lastFrameTime = now;

      const speed = target.isPerching
        ? 2.4
        : target.isAtHero || target.isAtFooter
        ? 12
        : 7.2;
      const alpha = 1 - Math.exp(-dt * speed);

      const distBefore = Math.hypot(target.x - cur.x, target.y - cur.y);
      const landingFlutter =
        target.isPerching && distBefore > 3
          ? Math.sin(now * 0.009) * Math.min(2.2, distBefore * 0.025)
          : 0;

      cur.x = lerp(cur.x, target.x, alpha) + landingFlutter;
      cur.y = lerp(cur.y, target.y, alpha) - Math.abs(landingFlutter) * 0.4;
      cur.rot = lerp(cur.rot, target.rot + landingFlutter * 3, alpha);
      cur.scale = lerp(cur.scale, target.scale, alpha);

      const distToTarget = Math.hypot(target.x - cur.x, target.y - cur.y);

      bow.classList.remove("is-flying", "is-perched");
      if (target.isPerching) {
        if (distToTarget < 2.2) {
          perchSettled = true;
          cur.x = target.x;
          cur.y = target.y;
          cur.rot = target.rot;
          cur.scale = target.scale;
          bow.classList.add("is-perched");
        } else {
          bow.classList.add("is-flying");
        }
      } else if (target.isAtHero || target.isAtFooter) {
        if (distToTarget < 1.2) {
          cur.x = target.x;
          cur.y = target.y;
          cur.rot = target.rot;
          cur.scale = target.scale;
        } else {
          bow.classList.add("is-flying");
        }
      } else {
        bow.classList.add("is-flying");
      }

      bow.style.opacity = "1";
      bow.style.transform = `translate3d(${cur.x.toFixed(1)}px, ${cur.y.toFixed(
        1
      )}px, 0) translate(-50%, -50%) rotate(${cur.rot.toFixed(
        2
      )}deg) scale(${cur.scale.toFixed(3)})`;

      const needsMoreFrames =
        (!target.isAtHero && !target.isAtFooter && !perchSettled) ||
        distToTarget > 0.8;

      if (needsMoreFrames) {
        rafId = window.requestAnimationFrame(tick);
      }
    };

    const ensureLoop = () => {
      if (!rafId) {
        lastFrameTime = performance.now();
        rafId = window.requestAnimationFrame(tick);
      }
    };

    const onScroll = (ev?: Event) => {
      let horizScroller: HTMLElement | undefined;

      if (ev && ev.target && ev.target !== document && ev.target !== window) {
        const scroller = ev.target as HTMLElement;
        const isHorizContainer =
          typeof scroller.scrollWidth === "number" &&
          scroller.scrollWidth > scroller.clientWidth + 12;

        if (isHorizContainer) {
          horizScroller = scroller;
          const prevLeft = lastScrollLeftMap.get(scroller) ?? scroller.scrollLeft;
          const dx = scroller.scrollLeft - prevLeft;
          lastScrollLeftMap.set(scroller, scroller.scrollLeft);

          perchTarget = null;
          perchSettled = false;
          const vw = window.innerWidth;
          const baseStartX = cur.x > 30 && cur.x < vw - 30 ? cur.x : vw * 0.5;
          const stepX = Math.max(-26, Math.min(26, dx * 0.55));
          horizFlight = {
            scroller,
            targetX: Math.max(36, Math.min(vw - 36, baseStartX + stepX)),
            tilt: dx !== 0 ? Math.max(-26, Math.min(26, -dx * 0.85)) : cur.rot,
            until: performance.now() + 520,
          };
        } else if (perchTarget) {
          if (scroller.contains(perchTarget.el)) {
            perchTarget = null;
            perchSettled = false;
          }
        } else if (currentInFlightZone) {
          cur.rot += 3;
        }
      } else {
        horizFlight = null;
        if (perchTarget) {
          perchTarget = null;
          perchSettled = false;
        }
      }

      if (idleTimer) window.clearTimeout(idleTimer);
      idleTimer = window.setTimeout(() => pickNearestPerch(horizScroller), 420);
      ensureLoop();
    };

    const onLayout = () => {
      ensureLoop();
    };

    onLayout();
    const t1 = window.setTimeout(onLayout, 200);
    const t2 = window.setTimeout(onLayout, 1150);

    const heroParent = findAnchor("hero", heroAnchorRef)?.parentElement;
    heroParent?.addEventListener("animationend", onLayout);

    document.addEventListener("scroll", onScroll, { passive: true, capture: true });
    window.addEventListener("resize", onLayout, { passive: true });
    window.visualViewport?.addEventListener("resize", onLayout, { passive: true });
    window.visualViewport?.addEventListener("scroll", onScroll, { passive: true });

    let ro: ResizeObserver | null = null;
    if (typeof ResizeObserver !== "undefined") {
      ro = new ResizeObserver(onLayout);
      ro.observe(document.body);
    }

    return () => {
      heroParent?.removeEventListener("animationend", onLayout);
      document.removeEventListener("scroll", onScroll, { capture: true });
      window.removeEventListener("resize", onLayout);
      window.visualViewport?.removeEventListener("resize", onLayout);
      window.visualViewport?.removeEventListener("scroll", onScroll);
      ro?.disconnect();
      if (idleTimer) window.clearTimeout(idleTimer);
      window.clearTimeout(t1);
      window.clearTimeout(t2);
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, [heroAnchorRef, footerAnchorRef]);

  return (
    <div
      ref={bowRef}
      aria-hidden="true"
      className="fixed top-0 left-0 z-[55] pointer-events-none select-none opacity-0 w-12 h-10 flex items-center justify-center"
      style={{ willChange: "transform" }}
    >
      <div className="relative flex items-center justify-center">
        <PookieBowSvg />
      </div>
    </div>
  );
}
