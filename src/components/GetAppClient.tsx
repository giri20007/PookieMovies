"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import {
  ArrowUpRight,
  Check,
  Download,
  Plus,
  Smartphone,
  Tablet,
  X,
} from "lucide-react";
import { PookieMFooter } from "./PookieMBrand";
import { StoryBow } from "./StoryBow";

export interface ReleaseInfo {
  version: string;
  sizeLabel: string;
  downloadUrl: string;
  releaseUrl: string;
  publishedLabel: string;
}

interface GetAppClientProps {
  release: ReleaseInfo;
}

interface ScreenItem {
  src: string;
  title: string;
  caption: string;
  kind: "phone" | "tablet";
}

const BOW_STOPS = [
  "hero",
  "phone",
  "stage",
  "gallery",
  "install",
  "faq",
  "cta",
];

const STAGE_ACTS = [
  {
    id: "discover",
    num: "01",
    eyebrow: "Discovery",
    title: "Every row stays fresh.",
    body: "Top 10, Trending, New Movies, and Series pull from dedicated catalog pages and deduplicate across the whole home screen — so the same poster never repeats row after row.",
    meta: "TMDB artwork · Honest ratings · Zero clutter",
    glow: "rgba(255, 77, 124, 0.24)",
  },
  {
    id: "playback",
    num: "02",
    eyebrow: "Playback",
    title: "Pick the exact release you want.",
    body: "Our movi.wasm engine checks codec compatibility automatically, reads HEVC, DV, HDR, DS4K, and SDR tags directly from filenames, and plays cleanly in Picture-in-Picture on Android.",
    meta: "Primary + fallback stream sources · Subtitles included",
    glow: "rgba(217, 70, 239, 0.22)",
  },
  {
    id: "together",
    num: "03",
    eyebrow: "Shared & Offline",
    title: "Made for two. Built to travel.",
    body: "Host a private Watch Together room synced over PeerJS P2P with voice chat and optional cloud relay fallback. Download titles offline through 4 parallel Range streams with pause and retry.",
    meta: "HTTPS-only · Zero ads · Hardware back-button support",
    glow: "rgba(251, 113, 133, 0.24)",
  },
];

const PHONE_SCREENS: ScreenItem[] = [
  {
    src: "/showcase/mobile-home.png",
    title: "Home & Featured Hero",
    caption: "Floating glass navigation dock with one-tap Play and Watchlist.",
    kind: "phone",
  },
  {
    src: "/showcase/mobile-rows.png",
    title: "Top 10 & Trending Feed",
    caption: "Ranked posters, real ratings, and smooth vertical browsing.",
    kind: "phone",
  },
];

const TABLET_SCREENS: ScreenItem[] = [
  {
    src: "/showcase/tablet-home.png",
    title: "Landscape Home",
    caption: "Full-bleed artwork set over the blush-silk linen texture.",
    kind: "tablet",
  },
  {
    src: "/showcase/tablet-rows.png",
    title: "Curated Discovery Rows",
    caption: "Deduplicated Top 10, Trending, New Movies, and Series.",
    kind: "tablet",
  },
  {
    src: "/showcase/tablet-detail.png",
    title: "Title Detail & Stream Files",
    caption: "Backdrops, metadata chips, trailers, and per-file quality tags.",
    kind: "tablet",
  },
  {
    src: "/showcase/tablet-onboarding.png",
    title: "Profile Onboarding",
    caption: "Choose an avatar, mascot companion, and favorite genres.",
    kind: "tablet",
  },
];

const FAQS = [
  {
    q: "Why isn’t PookieMovies on the Play Store?",
    a: "Publishing directly through GitHub Releases keeps every update immediate, ad-free, and auditable. Each APK is compiled automatically by GitHub Actions straight from this repository.",
  },
  {
    q: "Is the APK safe to install?",
    a: "The Android wrapper enforces HTTPS-only transport (cleartext disabled), turns off cloud backup, and requests no contacts, SMS, or location permissions. Camera and microphone are marked optional strictly for Watch Together calls.",
  },
  {
    q: "How do I install future updates?",
    a: "Download the newest PookieMovies.apk from the Releases page and open it to install directly over your previous build.",
  },
  {
    q: "Why use Email OTP instead of Google Sign-In inside the app?",
    a: "Android WebView blocks standard Google OAuth popups in embedded apps. Email OTP completes reliably inside the APK and keeps your profile and watchlist synced.",
  },
];

/** Pointer-reactive 3D tilt wrapper with subtle specular sheen. */
function TiltFrame({
  children,
  className = "",
  maxTilt = 5,
}: {
  children: React.ReactNode;
  className?: string;
  maxTilt?: number;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const sheenRef = useRef<HTMLDivElement>(null);

  const handleMove = useCallback(
    (e: React.MouseEvent<HTMLDivElement>) => {
      const el = ref.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      const px = (e.clientX - rect.left) / rect.width;
      const py = (e.clientY - rect.top) / rect.height;
      const rx = (0.5 - py) * maxTilt * 2;
      const ry = (px - 0.5) * maxTilt * 2;
      el.style.transform = `perspective(1200px) rotateX(${rx.toFixed(2)}deg) rotateY(${ry.toFixed(2)}deg) translate3d(0,-3px,0)`;
      if (sheenRef.current) {
        sheenRef.current.style.opacity = "1";
        sheenRef.current.style.background = `radial-gradient(circle 280px at ${(px * 100).toFixed(1)}% ${(py * 100).toFixed(1)}%, rgba(255,255,255,0.22), transparent 65%)`;
      }
    },
    [maxTilt]
  );

  const handleLeave = useCallback(() => {
    const el = ref.current;
    if (el) {
      el.style.transform =
        "perspective(1200px) rotateX(0deg) rotateY(0deg) translate3d(0,0,0)";
    }
    if (sheenRef.current) sheenRef.current.style.opacity = "0";
  }, []);

  return (
    <div
      ref={ref}
      onMouseMove={handleMove}
      onMouseLeave={handleLeave}
      className={`relative transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] ${className}`}
      style={{ willChange: "transform" }}
    >
      {children}
      <div
        ref={sheenRef}
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 rounded-[inherit] opacity-0 transition-opacity duration-300"
      />
    </div>
  );
}

/** Magnetic pull effect on primary CTA buttons. */
function MagneticLink({
  href,
  className,
  children,
}: {
  href: string;
  className: string;
  children: React.ReactNode;
}) {
  const ref = useRef<HTMLAnchorElement>(null);

  const onMove = (e: React.MouseEvent<HTMLAnchorElement>) => {
    const el = ref.current;
    if (!el) return;
    const r = el.getBoundingClientRect();
    const dx = (e.clientX - (r.left + r.width / 2)) * 0.18;
    const dy = (e.clientY - (r.top + r.height / 2)) * 0.24;
    el.style.transform = `translate3d(${dx.toFixed(1)}px, ${dy.toFixed(1)}px, 0)`;
  };

  const onLeave = () => {
    if (ref.current) ref.current.style.transform = "translate3d(0,0,0)";
  };

  return (
    <a
      ref={ref}
      href={href}
      onMouseMove={onMove}
      onMouseLeave={onLeave}
      className={className}
      style={{
        transition:
          "transform 0.35s cubic-bezier(0.22,1,0.36,1), background-color 0.2s ease, box-shadow 0.25s ease",
        willChange: "transform",
      }}
    >
      {children}
    </a>
  );
}

export function GetAppClient({ release }: GetAppClientProps) {
  const [galleryMode, setGalleryMode] = useState<"phone" | "tablet">("tablet");
  const [openFaq, setOpenFaq] = useState<number | null>(0);
  const [lightbox, setLightbox] = useState<ScreenItem | null>(null);
  const [activeAct, setActiveAct] = useState(0);
  const [activeStep, setActiveStep] = useState(0);

  const rootRef = useRef<HTMLDivElement>(null);
  const progressBarRef = useRef<HTMLDivElement>(null);
  const watermarkRef = useRef<HTMLDivElement>(null);
  const tabletHeroRef = useRef<HTMLDivElement>(null);
  const phoneHeroRef = useRef<HTMLDivElement>(null);
  const heroCopyRef = useRef<HTMLDivElement>(null);
  const stageRunwayRef = useRef<HTMLElement>(null);
  const stageProgressRef = useRef<HTMLDivElement>(null);
  const stageGlowRef = useRef<HTMLDivElement>(null);
  const stripSectionRef = useRef<HTMLElement>(null);
  const stripTopRef = useRef<HTMLDivElement>(null);
  const stripBotRef = useRef<HTMLDivElement>(null);
  const installSectionRef = useRef<HTMLElement>(null);
  const installSpineRef = useRef<HTMLDivElement>(null);
  const ctaCardRef = useRef<HTMLDivElement>(null);

  // Scroll-triggered reveals
  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    const targets = root.querySelectorAll(
      ".pkm-rv, .pkm-rv-scale, .pkm-rv-left, .pkm-rv-right, .pkm-line-draw"
    );

    if (typeof IntersectionObserver === "undefined") {
      targets.forEach((el) => el.classList.add("is-visible"));
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-visible");
            observer.unobserve(entry.target);
          }
        }
      },
      { threshold: 0.14, rootMargin: "0px 0px -36px 0px" }
    );

    targets.forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, []);

  // Master 60/120fps scroll choreography engine
  useEffect(() => {
    const reduced =
      typeof window !== "undefined" &&
      window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    if (reduced) return;

    let rafId = 0;
    let lastAct = 0;
    let lastStep = 0;

    const update = () => {
      rafId = 0;
      const y = window.scrollY || 0;
      const vh = window.innerHeight || 1;
      const docHeight = document.documentElement.scrollHeight - vh;
      const globalProg = docHeight > 0 ? Math.min(1, Math.max(0, y / docHeight)) : 0;

      // 1. Top reading progress bar
      if (progressBarRef.current) {
        progressBarRef.current.style.transform = `scaleX(${globalProg.toFixed(4)})`;
      }

      // 2. Hero parallax + 3D tilt back on scroll
      const hp = Math.min(1, Math.max(0, y / Math.max(520, vh * 0.85)));
      if (watermarkRef.current) {
        watermarkRef.current.style.transform = `translate3d(${(-hp * 90).toFixed(1)}px, ${(hp * 40).toFixed(1)}px, 0)`;
      }
      if (heroCopyRef.current) {
        heroCopyRef.current.style.transform = `translate3d(0, ${(-hp * 36).toFixed(1)}px, 0)`;
        heroCopyRef.current.style.opacity = `${Math.max(0.25, 1 - hp * 0.72).toFixed(3)}`;
      }
      if (tabletHeroRef.current) {
        const rotX = hp * 9;
        const sc = 1 - hp * 0.06;
        const ty = -hp * 46;
        tabletHeroRef.current.style.transform = `perspective(1400px) translate3d(0, ${ty.toFixed(1)}px, 0) rotateX(${rotX.toFixed(2)}deg) scale(${sc.toFixed(4)})`;
      }
      if (phoneHeroRef.current) {
        const ty = -hp * 124;
        const rotZ = -3 + hp * 3;
        phoneHeroRef.current.style.transform = `translate3d(0, ${ty.toFixed(1)}px, 0) rotate(${rotZ.toFixed(2)}deg)`;
      }

      // 3. Sticky Cinema Stage scrubbed progress (0 → 1)
      const runway = stageRunwayRef.current;
      if (runway && window.innerWidth >= 1024) {
        const r = runway.getBoundingClientRect();
        const scrollable = Math.max(1, r.height - vh);
        const sp = Math.min(1, Math.max(0, -r.top / scrollable));

        if (stageProgressRef.current) {
          stageProgressRef.current.style.transform = `scaleY(${sp.toFixed(4)})`;
        }

        const nextAct = sp < 0.34 ? 0 : sp < 0.68 ? 1 : 2;
        if (nextAct !== lastAct) {
          lastAct = nextAct;
          setActiveAct(nextAct);
          if (stageGlowRef.current) {
            stageGlowRef.current.style.background = `radial-gradient(circle at 60% 48%, ${STAGE_ACTS[nextAct].glow}, transparent 68%)`;
          }
        }
      }

      // 4. Velocity-linked counter-scrolling screenshot filmstrip
      const stripEl = stripSectionRef.current;
      if (stripEl) {
        const r = stripEl.getBoundingClientRect();
        const p = Math.min(1.2, Math.max(-0.2, (vh - r.top) / (vh + r.height)));
        const shift = (p - 0.5) * 140;
        if (stripTopRef.current) {
          stripTopRef.current.style.transform = `translate3d(${shift.toFixed(1)}px, 0, 0)`;
        }
        if (stripBotRef.current) {
          stripBotRef.current.style.transform = `translate3d(${(-shift).toFixed(1)}px, 0, 0)`;
        }
      }

      // 5. Install spine scroll draw (lights up steps 01 → 02 → 03)
      const instEl = installSectionRef.current;
      if (instEl) {
        const r = instEl.getBoundingClientRect();
        const ip = Math.min(1, Math.max(0, (vh * 0.72 - r.top) / Math.max(1, r.height * 0.78)));
        if (installSpineRef.current) {
          installSpineRef.current.style.transform = `scaleY(${ip.toFixed(4)})`;
        }
        const nextStep = ip < 0.28 ? 0 : ip < 0.62 ? 1 : 2;
        if (nextStep !== lastStep) {
          lastStep = nextStep;
          setActiveStep(nextStep);
        }
      }

      // 6. Final CTA curtain rise & scale
      const ctaEl = ctaCardRef.current;
      if (ctaEl) {
        const r = ctaEl.getBoundingClientRect();
        const cp = Math.min(1, Math.max(0, (vh - r.top) / Math.max(1, vh * 0.75)));
        const eased = cp * cp * (3 - 2 * cp);
        const sc = 0.93 + eased * 0.07;
        const ty = (1 - eased) * 40;
        ctaEl.style.transform = `translate3d(0, ${ty.toFixed(1)}px, 0) scale(${sc.toFixed(4)})`;
        ctaEl.style.opacity = `${(0.5 + eased * 0.5).toFixed(3)}`;
      }
    };

    const onScroll = () => {
      if (!rafId) rafId = window.requestAnimationFrame(update);
    };

    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, []);

  // Lightbox keyboard & scroll lock
  useEffect(() => {
    if (!lightbox) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setLightbox(null);
    };
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", onKey);
    };
  }, [lightbox]);

  const jumpToAct = (idx: number) => {
    const runway = stageRunwayRef.current;
    if (!runway) return;
    const r = runway.getBoundingClientRect();
    const startY = window.scrollY + r.top;
    const scrollable = Math.max(1, r.height - window.innerHeight);
    const targetFrac = idx === 0 ? 0.05 : idx === 1 ? 0.5 : 0.92;
    window.scrollTo({
      top: startY + scrollable * targetFrac,
      behavior: "smooth",
    });
  };

  const activeScreens =
    galleryMode === "phone" ? PHONE_SCREENS : TABLET_SCREENS;

  return (
    // overflow-x-clip keeps position:sticky working flawlessly across browsers!
    <div ref={rootRef} className="min-h-screen w-full overflow-x-clip text-[#1b0a12]">
      {/* Living Scroll-Choreographed PookieM Bow (desktop & tablet) */}
      <StoryBow stops={BOW_STOPS} />

      {/* Ultra-thin scroll progress hairline */}
      <div
        aria-hidden="true"
        className="fixed inset-x-0 top-0 z-50 h-[2.5px] pointer-events-none"
      >
        <div
          ref={progressBarRef}
          className="h-full w-full origin-left bg-gradient-to-r from-[#ff4d7c] via-[#ff8fb0] to-[#1b0a12]"
          style={{ transform: "scaleX(0)", willChange: "transform" }}
        />
      </div>

      {/* Minimal Floating Top Navigation */}
      <header className="sticky top-4 z-40 px-4">
        <nav
          aria-label="Primary"
          className="pkm-enter mx-auto flex w-fit max-w-full items-center gap-1 sm:gap-2 rounded-full border border-white/15 bg-[#190910]/90 px-2.5 py-1.5 sm:px-3.5 shadow-[0_14px_38px_-8px_rgba(27,10,18,0.42)] backdrop-blur-xl"
          style={{ animationDelay: "40ms" }}
        >
          <a
            href="#top"
            className="flex items-center px-2.5 font-display text-[17px] tracking-wide text-[#fffafc] leading-none transition hover:opacity-85"
          >
            Pk<span className="text-[#ff4d7c]">M</span>
          </a>

          <span className="h-4 w-px bg-white/15" aria-hidden="true" />

          <a
            href="#showcase"
            className="hidden sm:inline-flex rounded-full px-3 py-1.5 text-[12px] font-medium text-[#f7dce6]/75 transition hover:bg-white/5 hover:text-white"
          >
            Story
          </a>
          <a
            href="#gallery"
            className="rounded-full px-2.5 sm:px-3 py-1.5 text-[12px] font-medium text-[#f7dce6]/75 transition hover:bg-white/5 hover:text-white"
          >
            Screens
          </a>
          <a
            href="#install"
            className="rounded-full px-2.5 sm:px-3 py-1.5 text-[12px] font-medium text-[#f7dce6]/75 transition hover:bg-white/5 hover:text-white"
          >
            Install
          </a>

          <MagneticLink
            href={release.downloadUrl}
            className="pkm-sheen ml-1 inline-flex items-center gap-1.5 rounded-full bg-[#ff4d7c] px-3.5 sm:px-4 py-1.5 text-[12px] font-semibold text-white shadow-[0_6px_18px_-4px_rgba(255,77,124,0.65)] hover:bg-[#ff3b70]"
          >
            <Download className="h-3.5 w-3.5" strokeWidth={2.25} />
            <span>Download</span>
          </MagneticLink>
        </nav>
      </header>

      {/* MONUMENTAL SCROLL-SCRUBBED HERO */}
      <section id="top" className="relative mx-auto max-w-6xl px-5 pt-14 sm:pt-20">
        {/* Giant drifting background watermark */}
        <div
          ref={watermarkRef}
          aria-hidden="true"
          className="pointer-events-none select-none absolute -top-6 left-1/2 -translate-x-1/2 font-display text-[clamp(8rem,26vw,22rem)] leading-none tracking-tight text-[#1b0a12]/[0.035] whitespace-nowrap"
          style={{ willChange: "transform" }}
        >
          POOKIEM
        </div>

        {/* Soft ambient spotlights */}
        <div
          aria-hidden="true"
          className="pkm-ambient-orb pointer-events-none absolute left-[8%] top-10 h-72 w-72 rounded-full bg-[#ff4d7c]/[0.15] blur-3xl"
        />
        <div
          aria-hidden="true"
          className="pkm-ambient-orb-rev pointer-events-none absolute right-[6%] top-36 h-80 w-80 rounded-full bg-[#fffafc]/75 blur-3xl"
        />

        <div ref={heroCopyRef} className="relative mx-auto max-w-3xl text-center" style={{ willChange: "transform, opacity" }}>
          {/* Animated PookieM letter-spawn mark */}
          <div
            aria-label="PookieM"
            className="mb-3 inline-flex items-center justify-center font-display text-[28px] sm:text-[34px] leading-none tracking-wide text-[#1b0a12] select-none"
          >
            {"PookieM".split("").map((ch, idx) => (
              <span
                key={idx}
                className={`pkm-hero-word-letter ${ch === "M" ? "text-[#ff4d7c]" : ""}`}
                style={{ animationDelay: `${idx * 55}ms` }}
              >
                {ch}
              </span>
            ))}
          </div>

          <div className="block">
            <p
              className="pkm-enter inline-flex items-center gap-2.5 rounded-full border border-[#1b0a12]/12 bg-[#fffafc]/70 px-3.5 py-1.5 font-mono text-[10.5px] sm:text-[11px] font-medium uppercase tracking-[0.18em] text-[#1b0a12]/65 backdrop-blur"
              style={{ animationDelay: "120ms" }}
            >
              <span className="relative flex h-2 w-2 items-center justify-center">
                <span className="pkm-live-ring absolute inline-flex h-full w-full rounded-full bg-[#4ade80]" />
                <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-[#22c55e]" />
              </span>
              <span>Android</span>
              <span aria-hidden="true">·</span>
              <span>{release.version}</span>
              <span aria-hidden="true">·</span>
              <span>{release.sizeLabel}</span>
            </p>
          </div>

          <h1 className="relative mt-5 font-display uppercase leading-[0.95] tracking-[0.005em] text-[#1b0a12] text-[clamp(3.15rem,9vw,6rem)]">
            <span className="block overflow-hidden pb-1">
              <span className="pkm-mask-line" style={{ animationDelay: "180ms" }}>
                Watch together,
              </span>
            </span>
            <span className="block overflow-hidden pb-1">
              <span className="pkm-mask-line relative" style={{ animationDelay: "280ms" }}>
                right on{" "}
                <span className="relative inline-block text-[#ff4d7c]">
                  Android.
                  {/* Traveling bow Stop #1 */}
                  <span
                    data-bow-stop="hero"
                    data-bow-tilt="16"
                    data-bow-scale="0.92"
                    className="pointer-events-none absolute -right-7 -top-4 h-3 w-3"
                  />
                </span>
              </span>
            </span>
          </h1>

          <p
            className="pkm-enter mx-auto mt-6 max-w-lg text-[16px] sm:text-[18px] font-normal leading-[1.6] text-[#1b0a12]/72"
            style={{ animationDelay: "380ms" }}
          >
            Pick a movie, share your room code, and press play at the same
            second. No popups, no subscriptions, just one {release.sizeLabel}{" "}
            app.
          </p>

          <div
            className="pkm-enter mt-9 flex flex-wrap items-center justify-center gap-4"
            style={{ animationDelay: "460ms" }}
          >
            <MagneticLink
              href={release.downloadUrl}
              className="pkm-sheen group inline-flex items-center gap-2.5 rounded-full border border-[#1b0a12]/80 bg-[#ff4d7c] px-7 py-3.5 text-[15px] font-semibold text-white shadow-[0_14px_30px_-8px_rgba(255,77,124,0.58),inset_0_1px_0_rgba(255,255,255,0.3)] hover:bg-[#f23d6f]"
            >
              <Download
                className="h-4 w-4 transition-transform duration-300 group-hover:translate-y-0.5"
                strokeWidth={2.25}
              />
              <span>Download APK · {release.version}</span>
            </MagneticLink>

            <a
              href={release.releaseUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="group inline-flex items-center gap-1.5 rounded-full border border-[#1b0a12]/16 bg-[#fffafc]/70 px-6 py-3.5 text-[14px] font-medium text-[#1b0a12]/85 backdrop-blur transition hover:border-[#1b0a12]/35 hover:bg-[#fffafc] hover:-translate-y-0.5"
            >
              <span>Release notes</span>
              <ArrowUpRight className="h-4 w-4 opacity-65 transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
            </a>
          </div>

          {/* Subtle animated scroll cue */}
          <div
            className="pkm-enter mt-8 flex justify-center"
            style={{ animationDelay: "620ms" }}
            aria-hidden="true"
          >
            <a
              href="#showcase"
              className="flex flex-col items-center gap-1.5 text-[#1b0a12]/45 transition hover:text-[#ff4d7c]"
            >
              <span className="flex h-8 w-5 justify-center rounded-full border border-[#1b0a12]/25 pt-1.5">
                <span className="pkm-scroll-dot h-1.5 w-1 rounded-full bg-[#ff4d7c]" />
              </span>
            </a>
          </div>
        </div>

        {/* Staged Real-Product Studio Composition (scroll-scrubbed 3D depth + live floating pills) */}
        <div className="relative mx-auto mt-10 sm:mt-14 max-w-5xl pb-8 sm:pb-16">
          {/* Slowly spinning ambient rose conic spotlight behind the devices */}
          <div
            aria-hidden="true"
            className="pkm-halo-spin pointer-events-none absolute left-1/2 top-1/2 h-[380px] w-[380px] sm:h-[620px] sm:w-[620px] rounded-full opacity-35 blur-3xl"
            style={{
              background:
                "conic-gradient(from 0deg, rgba(255,77,124,0.45), rgba(255,250,252,0.15), rgba(217,70,239,0.28), rgba(255,77,124,0.45))",
            }}
          />

          {/* Floating live mini pills (refined dark glass, matching app capsule) */}
          <div
            aria-hidden="true"
            className="pkm-enter pkm-chip-float-a hidden md:flex items-center gap-2.5 absolute -left-4 top-8 z-30 rounded-full border border-white/15 bg-[#190910]/92 px-3.5 py-2 text-[11px] font-medium text-[#f7dce6] shadow-[0_14px_30px_-8px_rgba(27,10,18,0.42)] backdrop-blur-md"
            style={{ animationDelay: "740ms" }}
          >
            <span className="relative flex h-2 w-2 items-center justify-center">
              <span className="pkm-live-ring absolute inline-flex h-full w-full rounded-full bg-[#4ade80]" />
              <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-[#4ade80]" />
            </span>
            <span className="font-mono tracking-wide">Room synced · 2 watching</span>
          </div>

          <div
            aria-hidden="true"
            className="pkm-enter pkm-chip-float-b hidden md:flex items-center gap-2 absolute -right-3 top-20 z-30 rounded-full border border-white/15 bg-[#190910]/92 px-3.5 py-2 text-[11px] font-medium text-[#f7dce6] shadow-[0_14px_30px_-8px_rgba(27,10,18,0.42)] backdrop-blur-md"
            style={{ animationDelay: "860ms" }}
          >
            <span className="h-1.5 w-1.5 rounded-full bg-[#ff4d7c]" />
            <span className="font-mono tracking-wide">4K HDR · Zero ads</span>
          </div>

          <div
            aria-hidden="true"
            className="pkm-enter pkm-chip-float-a hidden md:flex items-center gap-2.5 absolute right-6 bottom-6 z-30 rounded-full border border-white/15 bg-[#190910]/92 px-3.5 py-2 text-[11px] font-medium text-[#f7dce6] shadow-[0_14px_30px_-8px_rgba(27,10,18,0.42)] backdrop-blur-md"
            style={{ animationDelay: "960ms" }}
          >
            <span className="flex h-3 items-end gap-[2.5px]">
              {[0, 0.2, 0.45, 0.15].map((delay, i) => (
                <span
                  key={i}
                  className="pkm-eq-bar w-[2.5px] h-full rounded-full bg-[#ff4d7c]"
                  style={{ animationDelay: `${delay}s` }}
                />
              ))}
            </span>
            <span className="font-mono tracking-wide">Playing smooth</span>
          </div>
          <div
            ref={tabletHeroRef}
            className="pkm-device-enter relative mx-auto w-full sm:w-[92%] sm:ml-auto"
            style={{ animationDelay: "460ms", willChange: "transform" }}
          >
            <TiltFrame maxTilt={3.5} className="rounded-[22px] sm:rounded-[30px]">
              <div className="rounded-[22px] sm:rounded-[30px] border border-white/25 bg-[#16080f] p-2 sm:p-3 shadow-[0_38px_80px_-24px_rgba(27,10,18,0.45),0_12px_24px_-10px_rgba(27,10,18,0.22)]">
                <div className="overflow-hidden rounded-[15px] sm:rounded-[20px] bg-[#1b0a12] ring-1 ring-white/10">
                  <img
                    src="/showcase/tablet-home.png"
                    alt="PookieMovies featured hero screen in landscape"
                    className="block w-full h-auto"
                    fetchPriority="high"
                  />
                </div>
              </div>
            </TiltFrame>
          </div>

          <div
            ref={phoneHeroRef}
            className="pkm-device-enter relative mx-auto -mt-14 w-[56%] max-w-[238px] sm:absolute sm:bottom-0 sm:left-0 sm:mt-0 sm:w-[236px]"
            style={{ animationDelay: "620ms", willChange: "transform" }}
          >
            <div className="pkm-gentle-float relative">
              {/* Traveling bow Stop #2 (perches on the phone corner) */}
              <span
                data-bow-stop="phone"
                data-bow-tilt="-14"
                data-bow-scale="0.95"
                className="pointer-events-none absolute -right-2 -top-2 z-20 h-3 w-3"
              />
              <TiltFrame maxTilt={6.5} className="rounded-[30px]">
                <div className="rounded-[30px] border border-white/20 bg-[#14070d] p-2 shadow-[0_32px_68px_-16px_rgba(27,10,18,0.58),0_0_0_1px_rgba(27,10,18,0.3)]">
                  <div
                    aria-hidden="true"
                    className="mx-auto mb-1.5 h-1 w-12 rounded-full bg-white/18"
                  />
                  <div className="overflow-hidden rounded-[22px] bg-[#1d0b13] ring-1 ring-white/10">
                    <img
                      src="/showcase/mobile-home.png"
                      alt="PookieMovies Android phone home screen"
                      className="block w-full h-auto"
                      fetchPriority="high"
                    />
                  </div>
                </div>
              </TiltFrame>
            </div>
          </div>
        </div>
      </section>

      {/* QUIET SPEC STRIP */}
      <section className="mx-auto max-w-5xl px-5 py-10 sm:py-12">
        <div className="pkm-line-draw h-px bg-[#1b0a12]/14" />
        <div className="grid grid-cols-2 md:grid-cols-4 divide-y md:divide-y-0 md:divide-x divide-[#1b0a12]/12">
          {[
            { label: "Playback Engine", value: "movi.wasm" },
            { label: "Downloads", value: "4× Parallel" },
            { label: "Watch Together", value: "P2P + Voice" },
            { label: "Package Size", value: release.sizeLabel },
          ].map((stat, idx) => (
            <div
              key={stat.label}
              className="pkm-rv px-4 py-6 text-center"
              style={{ transitionDelay: `${idx * 80}ms` }}
            >
              <div className="font-display text-2xl sm:text-3xl tracking-wide text-[#1b0a12]">
                {stat.value}
              </div>
              <div className="mt-1 font-mono text-[10.5px] uppercase tracking-[0.16em] text-[#1b0a12]/55">
                {stat.label}
              </div>
            </div>
          ))}
        </div>
        <div className="pkm-line-draw h-px bg-[#1b0a12]/14" />
      </section>

      {/* PINNED STICKY SCROLL-SCRUBBED CINEMA STAGE (DESKTOP) */}
      <section
        id="showcase"
        ref={stageRunwayRef}
        className="relative mx-auto mt-4 max-w-[1360px] px-3 sm:px-5 lg:h-[290vh]"
      >
        {/* Desktop Pinned Stage */}
        <div className="hidden lg:flex lg:sticky lg:top-0 lg:h-screen lg:items-center">
          <div className="relative w-full overflow-hidden rounded-[36px] bg-[#16080f] px-12 py-12 text-[#fffafc] shadow-[0_36px_90px_-28px_rgba(27,10,18,0.58)]">
            {/* Dynamic ambient color shift driven by active Act */}
            <div
              ref={stageGlowRef}
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 transition-[background] duration-700 ease-out"
              style={{
                background: `radial-gradient(circle at 60% 48%, ${STAGE_ACTS[0].glow}, transparent 68%)`,
              }}
            />

            {/* Traveling bow Stop #3 (glows inside dark cinema stage) */}
            <span
              data-bow-stop="stage"
              data-bow-dark="true"
              data-bow-tilt="10"
              data-bow-scale="1.06"
              className="pointer-events-none absolute right-12 top-12 h-3 w-3"
            />

            <div className="relative mx-auto grid max-w-6xl grid-cols-12 items-center gap-12">
              {/* Left Kinetic Chapter Rail + Morphing Copy */}
              <div className="col-span-5 flex gap-7">
                {/* Vertical Scrubbed Progress Rail */}
                <div className="flex flex-col items-center pt-1.5">
                  <div className="relative h-56 w-[2px] overflow-hidden rounded-full bg-white/14">
                    <div
                      ref={stageProgressRef}
                      className="h-full w-full origin-top bg-gradient-to-b from-[#ff4d7c] via-[#e879f9] to-[#fb7185]"
                      style={{ transform: "scaleY(0)", willChange: "transform" }}
                    />
                  </div>
                  <div className="mt-4 flex flex-col gap-2">
                    {STAGE_ACTS.map((act, i) => (
                      <button
                        key={act.id}
                        type="button"
                        onClick={() => jumpToAct(i)}
                        className={`font-mono text-[10.5px] font-semibold tracking-wider transition ${
                          activeAct === i
                            ? "text-[#ff8fb0]"
                            : "text-white/30 hover:text-white/70"
                        }`}
                      >
                        {act.num}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Morphing Act Text */}
                <div className="relative h-[300px] flex-1">
                  {STAGE_ACTS.map((act, i) => {
                    const state =
                      activeAct === i
                        ? "active"
                        : activeAct > i
                        ? "before"
                        : "after";
                    return (
                      <div
                        key={act.id}
                        data-state={state}
                        className="pkm-stage-slide absolute inset-0 flex flex-col justify-center"
                      >
                        <p className="font-mono text-[11px] uppercase tracking-[0.22em] text-[#ff8fb0]">
                          {act.num} · {act.eyebrow}
                        </p>
                        <h2 className="mt-3 font-display text-5xl uppercase leading-[0.96] text-[#fffafc]">
                          {act.title}
                        </h2>
                        <p className="mt-5 text-[15px] leading-[1.7] text-[#f7dce6]/75">
                          {act.body}
                        </p>
                        <p className="mt-5 font-mono text-[11px] text-[#f7dce6]/45">
                          {act.meta}
                        </p>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Right Morphing Live Device Screen */}
              <div className="col-span-7 relative h-[430px] flex items-center justify-center">
                {/* Act 01 Screen */}
                <div
                  data-state={
                    activeAct === 0 ? "active" : "before"
                  }
                  className="pkm-stage-slide absolute inset-0 flex items-center justify-center"
                >
                  <div className="w-full overflow-hidden rounded-2xl border border-white/15 bg-[#1d0b13] shadow-[0_32px_70px_-20px_rgba(0,0,0,0.85)]">
                    <img
                      src="/showcase/tablet-rows.png"
                      alt="PookieMovies Top 10 and Trending rows"
                      className="block w-full h-auto"
                    />
                  </div>
                </div>

                {/* Act 02 Screen */}
                <div
                  data-state={
                    activeAct === 1
                      ? "active"
                      : activeAct > 1
                      ? "before"
                      : "after"
                  }
                  className="pkm-stage-slide absolute inset-0 flex items-center justify-center"
                >
                  <div className="w-full overflow-hidden rounded-2xl border border-white/15 bg-[#1d0b13] shadow-[0_32px_70px_-20px_rgba(0,0,0,0.85)]">
                    <img
                      src="/showcase/tablet-detail.png"
                      alt="PookieMovies title detail and quality selector"
                      className="block w-full h-auto"
                    />
                  </div>
                </div>

                {/* Act 03 Dual-Device Screen */}
                <div
                  data-state={activeAct === 2 ? "active" : "after"}
                  className="pkm-stage-slide absolute inset-0 flex items-center justify-center gap-6"
                >
                  <div className="w-[38%] max-w-[205px] overflow-hidden rounded-[26px] border border-white/20 bg-[#0d0408] p-1.5 shadow-[0_30px_64px_-18px_rgba(0,0,0,0.9)]">
                    <div className="overflow-hidden rounded-[20px]">
                      <img
                        src="/showcase/mobile-rows.png"
                        alt="PookieMovies Android feed"
                        className="block w-full h-auto"
                      />
                    </div>
                  </div>
                  <div className="w-[58%] overflow-hidden rounded-2xl border border-white/15 bg-[#1d0b13] shadow-[0_32px_70px_-20px_rgba(0,0,0,0.85)]">
                    <img
                      src="/showcase/tablet-onboarding.png"
                      alt="PookieMovies onboarding experience"
                      className="block w-full h-auto"
                    />
                  </div>
                </div>
              </div>
            </div>

            {/* Subtle scroll cue */}
            <div className="relative mt-8 flex items-center justify-between font-mono text-[10.5px] uppercase tracking-[0.2em] text-white/40">
              <span>Scroll to step through</span>
              <span>
                Act {STAGE_ACTS[activeAct].num} / 03 — {STAGE_ACTS[activeAct].eyebrow}
              </span>
            </div>
          </div>
        </div>

        {/* Mobile / Tablet Stacked Chapters (ultra-smooth native scrolling) */}
        <div className="lg:hidden overflow-hidden rounded-[28px] bg-[#16080f] px-6 py-14 text-[#fffafc] shadow-[0_28px_70px_-24px_rgba(27,10,18,0.5)] space-y-16">
          {STAGE_ACTS.map((act, i) => (
            <div key={act.id} className="pkm-rv-scale space-y-5">
              <div>
                <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-[#ff8fb0]">
                  {act.num} · {act.eyebrow}
                </p>
                <h2 className="mt-2 font-display text-4xl uppercase leading-[0.98]">
                  {act.title}
                </h2>
                <p className="mt-3 text-[15px] leading-[1.65] text-[#f7dce6]/74">
                  {act.body}
                </p>
              </div>
              {i === 0 && (
                <img
                  src="/showcase/tablet-rows.png"
                  alt={act.title}
                  loading="lazy"
                  className="w-full rounded-2xl border border-white/12"
                />
              )}
              {i === 1 && (
                <img
                  src="/showcase/tablet-detail.png"
                  alt={act.title}
                  loading="lazy"
                  className="w-full rounded-2xl border border-white/12"
                />
              )}
              {i === 2 && (
                <div className="flex items-center gap-4">
                  <img
                    src="/showcase/mobile-rows.png"
                    alt="PookieMovies Android feed"
                    loading="lazy"
                    className="w-[42%] rounded-[20px] border border-white/15"
                  />
                  <img
                    src="/showcase/tablet-onboarding.png"
                    alt="PookieMovies onboarding"
                    loading="lazy"
                    className="w-[56%] rounded-xl border border-white/12"
                  />
                </div>
              )}
            </div>
          ))}
        </div>
      </section>

      {/* KINETIC COUNTER-SCROLLING FILMSTRIP */}
      <section
        ref={stripSectionRef}
        aria-label="In-app filmstrip"
        className="relative py-16 sm:py-24 overflow-hidden"
      >
        <div
          ref={stripTopRef}
          className="flex gap-5 px-4 w-[140%] -ml-[12%]"
          style={{ willChange: "transform" }}
        >
          {[
            TABLET_SCREENS[0],
            TABLET_SCREENS[1],
            TABLET_SCREENS[2],
            TABLET_SCREENS[3],
          ].map((shot) => (
            <button
              key={`top-${shot.src}`}
              type="button"
              onClick={() => setLightbox(shot)}
              className="w-[28%] min-w-[260px] shrink-0 overflow-hidden rounded-2xl border border-[#1b0a12]/12 bg-[#16080f] shadow-[0_18px_40px_-20px_rgba(27,10,18,0.35)] transition duration-500 hover:scale-[1.03]"
            >
              <img
                src={shot.src}
                alt={shot.title}
                loading="lazy"
                className="block w-full h-auto"
              />
            </button>
          ))}
        </div>
        <div
          ref={stripBotRef}
          className="mt-5 flex gap-5 px-4 w-[140%] -ml-[6%]"
          style={{ willChange: "transform" }}
        >
          {[
            TABLET_SCREENS[2],
            TABLET_SCREENS[3],
            TABLET_SCREENS[0],
            TABLET_SCREENS[1],
          ].map((shot) => (
            <button
              key={`bot-${shot.src}`}
              type="button"
              onClick={() => setLightbox(shot)}
              className="w-[28%] min-w-[260px] shrink-0 overflow-hidden rounded-2xl border border-[#1b0a12]/12 bg-[#16080f] shadow-[0_18px_40px_-20px_rgba(27,10,18,0.35)] transition duration-500 hover:scale-[1.03]"
            >
              <img
                src={shot.src}
                alt={shot.title}
                loading="lazy"
                className="block w-full h-auto"
              />
            </button>
          ))}
        </div>
      </section>

      {/* INTERACTIVE SCREENSHOT GALLERY */}
      <section id="gallery" className="relative mx-auto max-w-6xl px-5 pt-6 sm:pt-10">
        {/* Traveling bow Stop #4 */}
        <span
          data-bow-stop="gallery"
          data-bow-tilt="-10"
          data-bow-scale="0.9"
          className="pointer-events-none absolute left-8 -top-6 h-3 w-3"
        />

        <div className="pkm-rv flex flex-col sm:flex-row sm:items-end justify-between gap-5 mb-10">
          <div>
            <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-[#ff4d7c]">
              Screenshots
            </p>
            <h2 className="mt-2 font-display text-4xl sm:text-5xl uppercase leading-none text-[#1b0a12]">
              Look around inside.
            </h2>
          </div>

          <div className="inline-flex w-fit items-center gap-1 rounded-full border border-[#1b0a12]/12 bg-[#fffafc]/75 p-1 backdrop-blur shadow-sm">
            <button
              type="button"
              onClick={() => setGalleryMode("phone")}
              className={`inline-flex items-center gap-1.5 rounded-full px-4 py-1.5 text-[12px] font-semibold transition-all duration-300 ${
                galleryMode === "phone"
                  ? "bg-[#1b0a12] text-[#fffafc] shadow-md"
                  : "text-[#1b0a12]/65 hover:text-[#1b0a12]"
              }`}
            >
              <Smartphone className="h-3.5 w-3.5" />
              Phone
            </button>
            <button
              type="button"
              onClick={() => setGalleryMode("tablet")}
              className={`inline-flex items-center gap-1.5 rounded-full px-4 py-1.5 text-[12px] font-semibold transition-all duration-300 ${
                galleryMode === "tablet"
                  ? "bg-[#1b0a12] text-[#fffafc] shadow-md"
                  : "text-[#1b0a12]/65 hover:text-[#1b0a12]"
              }`}
            >
              <Tablet className="h-3.5 w-3.5" />
              Tablet
            </button>
          </div>
        </div>

        <div key={galleryMode}>
          {galleryMode === "phone" ? (
            <div className="mx-auto grid max-w-3xl gap-8 sm:grid-cols-2">
              {activeScreens.map((shot, idx) => (
                <button
                  key={shot.src}
                  type="button"
                  onClick={() => setLightbox(shot)}
                  className="pkm-tab-in group text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-[#ff4d7c] rounded-3xl"
                  style={{ animationDelay: `${idx * 90}ms` }}
                >
                  <TiltFrame
                    maxTilt={5.5}
                    className="mx-auto max-w-[270px] rounded-[34px]"
                  >
                    <div className="rounded-[34px] border border-white/25 bg-[#16080f] p-2 shadow-[0_28px_56px_-22px_rgba(27,10,18,0.45)] transition duration-500 group-hover:shadow-[0_34px_64px_-20px_rgba(27,10,18,0.55)]">
                      <div className="overflow-hidden rounded-[26px]">
                        <img
                          src={shot.src}
                          alt={shot.title}
                          loading="lazy"
                          className="block w-full h-auto transition-transform duration-700 group-hover:scale-[1.03]"
                        />
                      </div>
                    </div>
                  </TiltFrame>
                  <div className="mt-5 text-center">
                    <div className="text-[15px] font-semibold text-[#1b0a12]">
                      {shot.title}
                    </div>
                    <div className="mt-1 text-[13px] text-[#1b0a12]/60">
                      {shot.caption}
                    </div>
                  </div>
                </button>
              ))}
            </div>
          ) : (
            <div className="grid gap-6 sm:grid-cols-2">
              {activeScreens.map((shot, idx) => (
                <button
                  key={shot.src}
                  type="button"
                  onClick={() => setLightbox(shot)}
                  className="pkm-tab-in group overflow-hidden rounded-[22px] border border-[#1b0a12]/10 bg-[#fffafc]/85 text-left shadow-[0_18px_42px_-22px_rgba(27,10,18,0.28)] transition duration-500 hover:-translate-y-1.5 hover:shadow-[0_28px_60px_-22px_rgba(27,10,18,0.4)] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#ff4d7c]"
                  style={{ animationDelay: `${idx * 75}ms` }}
                >
                  <div className="overflow-hidden bg-[#16080f]">
                    <img
                      src={shot.src}
                      alt={shot.title}
                      loading="lazy"
                      className="block w-full h-auto transition-transform duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-[1.04]"
                    />
                  </div>
                  <div className="flex items-center justify-between gap-3 px-5 py-4">
                    <div>
                      <div className="text-[15px] font-semibold text-[#1b0a12]">
                        {shot.title}
                      </div>
                      <div className="mt-0.5 text-[13px] text-[#1b0a12]/60">
                        {shot.caption}
                      </div>
                    </div>
                    <ArrowUpRight className="h-4 w-4 shrink-0 text-[#1b0a12]/35 transition-all duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-[#ff4d7c]" />
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* INSTALL FLOW WITH LIVE SCROLL-DRAWN SPINE & RELEASE LEDGER */}
      <section
        id="install"
        ref={installSectionRef}
        className="relative mx-auto max-w-6xl px-5 pt-24 sm:pt-28"
      >
        <div className="grid gap-14 lg:grid-cols-12 items-start">
          {/* Steps with glowing vertical spine */}
          <div className="lg:col-span-7">
            <div className="pkm-rv">
              <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-[#ff4d7c]">
                Installation
              </p>
              <h2 className="mt-2 font-display text-4xl sm:text-5xl uppercase leading-none text-[#1b0a12]">
                Ready in under a minute.
              </h2>
            </div>

            <div className="relative mt-10 pl-12">
              {/* Background line + live scroll-drawn rose fill */}
              <div
                aria-hidden="true"
                className="absolute left-[18px] top-3 bottom-3 w-[2px] rounded-full bg-[#1b0a12]/12 overflow-hidden"
              >
                <div
                  ref={installSpineRef}
                  className="pkm-spine-fill h-full w-full bg-gradient-to-b from-[#ff4d7c] to-[#1b0a12]"
                  style={{ transform: "scaleY(0)" }}
                />
              </div>

              <ol className="space-y-9">
                {[
                  {
                    num: "01",
                    title: "Download the latest APK",
                    desc: `Tap any Download button to fetch PookieMovies.apk (${release.version} · ${release.sizeLabel}) directly from GitHub Releases.`,
                  },
                  {
                    num: "02",
                    title: "Confirm Android install permission",
                    desc: "Open the file and enable Install unknown apps for your browser or file manager if Android prompts you.",
                  },
                  {
                    num: "03",
                    title: "Sign in with Email OTP",
                    desc: "Enter your email for a one-time code, finish onboarding, and start watching with your watchlist synced automatically.",
                  },
                ].map((step, i) => {
                  const lit = activeStep >= i;
                  return (
                    <li
                      key={step.num}
                      className="pkm-rv relative"
                      style={{ transitionDelay: `${i * 80}ms` }}
                    >
                      <span
                        className={`absolute -left-12 top-0.5 flex h-9 w-9 items-center justify-center rounded-full border font-mono text-xs font-bold transition-all duration-500 ${
                          lit
                            ? "border-[#ff4d7c] bg-[#ff4d7c] text-white scale-110 shadow-[0_8px_20px_-6px_rgba(255,77,124,0.7)]"
                            : "border-[#1b0a12]/18 bg-[#fffafc] text-[#1b0a12]/55"
                        }`}
                      >
                        {activeStep > i ? (
                          <Check className="h-4 w-4" strokeWidth={2.8} />
                        ) : (
                          step.num
                        )}
                      </span>
                      <h3 className="text-lg font-semibold text-[#1b0a12]">
                        {step.title}
                      </h3>
                      <p className="mt-1.5 text-[14.5px] leading-relaxed text-[#1b0a12]/68">
                        {step.desc}
                      </p>
                    </li>
                  );
                })}
              </ol>
            </div>
          </div>

          {/* Refined Release Ledger */}
          <aside
            className="pkm-rv-scale relative lg:col-span-5"
            style={{ transitionDelay: "140ms" }}
          >
            {/* Traveling bow Stop #5 */}
            <span
              data-bow-stop="install"
              data-bow-tilt="14"
              data-bow-scale="0.92"
              className="pointer-events-none absolute -top-3 right-6 z-20 h-3 w-3"
            />
            <TiltFrame maxTilt={3.5} className="rounded-[24px]">
              <div className="rounded-[24px] border border-[#1b0a12]/12 bg-[#fffafc]/90 p-6 sm:p-7 shadow-[0_24px_60px_-28px_rgba(27,10,18,0.28)] backdrop-blur">
                <div className="flex items-start justify-between gap-4 border-b border-[#1b0a12]/10 pb-5">
                  <div>
                    <p className="font-mono text-[10.5px] uppercase tracking-[0.18em] text-[#1b0a12]/50">
                      Release Details
                    </p>
                    <h3 className="mt-1 font-display text-2xl uppercase tracking-wide text-[#1b0a12]">
                      PookieMovies.apk
                    </h3>
                  </div>
                  <span className="rounded-full bg-[#1b0a12] px-3 py-1 font-mono text-[11px] font-medium text-[#f7dce6]">
                    {release.version}
                  </span>
                </div>

                <dl className="divide-y divide-[#1b0a12]/10 text-[13px]">
                  {[
                    ["Package", "com.pookiemovies.app"],
                    ["Size", release.sizeLabel],
                    ["Published", release.publishedLabel],
                    ["Compatibility", "Android 5.1+ (API 22–34)"],
                    ["Security", "HTTPS only · Backup off"],
                    ["License", "MIT Open Source"],
                  ].map(([label, value]) => (
                    <div
                      key={label}
                      className="flex items-center justify-between gap-4 py-3"
                    >
                      <dt className="text-[#1b0a12]/55">{label}</dt>
                      <dd className="font-mono text-[12px] font-medium text-[#1b0a12] text-right break-all">
                        {value}
                      </dd>
                    </div>
                  ))}
                </dl>

                <div className="mt-6 flex flex-col gap-2.5">
                  <MagneticLink
                    href={release.downloadUrl}
                    className="pkm-sheen inline-flex w-full items-center justify-center gap-2 rounded-full bg-[#ff4d7c] px-5 py-3 text-[14px] font-semibold text-white shadow-[0_12px_26px_-8px_rgba(255,77,124,0.55)] hover:bg-[#f23d6f]"
                  >
                    <Download className="h-4 w-4" strokeWidth={2.25} />
                    Download {release.version}
                  </MagneticLink>
                  <a
                    href={release.releaseUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="group inline-flex w-full items-center justify-center gap-1.5 rounded-full border border-[#1b0a12]/14 px-5 py-2.5 text-[13px] font-medium text-[#1b0a12]/80 transition hover:border-[#1b0a12]/30 hover:text-[#1b0a12]"
                  >
                    <span>Open on GitHub</span>
                    <ArrowUpRight className="h-3.5 w-3.5 transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                  </a>
                </div>
              </div>
            </TiltFrame>
          </aside>
        </div>
      </section>

      {/* MINIMAL HAIRLINE FAQ */}
      <section className="relative mx-auto max-w-3xl px-5 pt-24 sm:pt-28">
        {/* Traveling bow Stop #6 */}
        <span
          data-bow-stop="faq"
          data-bow-tilt="-14"
          data-bow-scale="0.88"
          className="pointer-events-none absolute -left-2 top-28 h-3 w-3"
        />
        <div className="pkm-rv mb-9">
          <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-[#ff4d7c]">
            Questions
          </p>
          <h2 className="mt-2 font-display text-4xl sm:text-5xl uppercase leading-none text-[#1b0a12]">
            Good to know.
          </h2>
        </div>

        <div className="pkm-line-draw h-px bg-[#1b0a12]/16" />
        <div className="divide-y divide-[#1b0a12]/14">
          {FAQS.map((item, idx) => {
            const isOpen = openFaq === idx;
            return (
              <div
                key={item.q}
                className="pkm-rv"
                style={{ transitionDelay: `${idx * 60}ms` }}
              >
                <button
                  type="button"
                  onClick={() => setOpenFaq(isOpen ? null : idx)}
                  aria-expanded={isOpen}
                  className="group flex w-full items-center justify-between gap-6 py-5 text-left"
                >
                  <span className="text-[15.5px] font-semibold text-[#1b0a12] transition-colors group-hover:text-[#ff4d7c]">
                    {item.q}
                  </span>
                  <span
                    className={`inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full border transition-all duration-300 ${
                      isOpen
                        ? "border-[#1b0a12] bg-[#1b0a12] text-[#fffafc] rotate-45"
                        : "border-[#1b0a12]/15 text-[#1b0a12]/70 group-hover:border-[#ff4d7c] group-hover:text-[#ff4d7c]"
                    }`}
                  >
                    <Plus className="h-3.5 w-3.5" strokeWidth={2.25} />
                  </span>
                </button>
                <div
                  className="pkm-acc-body"
                  data-open={isOpen ? "true" : "false"}
                >
                  <div className="pkm-acc-inner">
                    <p className="pb-5 pr-10 text-[14.5px] leading-[1.7] text-[#1b0a12]/70">
                      {item.a}
                    </p>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
        <div className="pkm-line-draw h-px bg-[#1b0a12]/16" />
      </section>

      {/* CLOSING CURTAIN CALL TO ACTION */}
      <section className="mx-auto max-w-5xl px-5 pt-24 sm:pt-28 pb-12">
        <div
          ref={ctaCardRef}
          className="relative overflow-hidden rounded-[32px] bg-[#16080f] px-6 py-16 sm:px-14 sm:py-20 text-center text-[#fffafc] shadow-[0_32px_80px_-28px_rgba(27,10,18,0.52)]"
          style={{ willChange: "transform, opacity" }}
        >
          <div
            aria-hidden="true"
            className="pkm-ambient-orb pointer-events-none absolute -top-28 left-1/2 -translate-x-1/2 h-64 w-[540px] rounded-full bg-[#ff4d7c]/28 blur-3xl"
          />
          <p className="relative font-mono text-[11px] uppercase tracking-[0.22em] text-[#ff8fb0]">
            PookieMovies · {release.version}
          </p>
          <h2 className="relative mt-4 inline-block font-display text-[clamp(2.5rem,7vw,4.5rem)] uppercase leading-[0.95]">
            Press play{" "}
            <span className="relative inline-block text-[#ff4d7c]">
              tonight.
              {/* Traveling bow Stop #7 (final crown on dark stage!) */}
              <span
                data-bow-stop="cta"
                data-bow-dark="true"
                data-bow-tilt="16"
                data-bow-scale="1.15"
                className="pointer-events-none absolute -right-8 -top-5 h-3 w-3"
              />
            </span>
          </h2>
          <p className="relative mx-auto mt-4 max-w-md text-[15px] leading-relaxed text-[#f7dce6]/72">
            Free, lightweight, and built without ads for phones and tablets.
          </p>
          <div className="relative mt-9 flex flex-wrap items-center justify-center gap-4">
            <MagneticLink
              href={release.downloadUrl}
              className="pkm-sheen group inline-flex items-center gap-2.5 rounded-full bg-[#ff4d7c] px-8 py-3.5 text-[15px] font-semibold text-white shadow-[0_14px_30px_-8px_rgba(255,77,124,0.65)] hover:bg-[#ff3b70]"
            >
              <Download
                className="h-4 w-4 transition-transform duration-300 group-hover:translate-y-0.5"
                strokeWidth={2.25}
              />
              Download PookieMovies.apk
            </MagneticLink>
            <a
              href="https://github.com/giri20007/PookieMovies"
              target="_blank"
              rel="noopener noreferrer"
              className="group inline-flex items-center gap-1.5 rounded-full border border-white/20 px-6 py-3.5 text-[14px] font-medium text-[#f7dce6] transition hover:border-white/45 hover:bg-white/5 hover:-translate-y-0.5"
            >
              <span>Source on GitHub</span>
              <ArrowUpRight className="h-4 w-4 opacity-70 transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
            </a>
          </div>
        </div>
      </section>

      <div className="px-5 pb-10">
        <PookieMFooter />
      </div>

      {/* Screenshot Lightbox */}
      {lightbox && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={lightbox.title}
          onClick={() => setLightbox(null)}
          className="pkm-lightbox-bg fixed inset-0 z-50 flex items-center justify-center bg-[#11050b]/85 p-4 backdrop-blur-md"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="pkm-lightbox-card relative max-h-[92vh] w-full max-w-4xl overflow-auto rounded-3xl border border-white/15 bg-[#190910] p-3 sm:p-5 text-[#fffafc] shadow-2xl"
          >
            <div className="mb-3 flex items-center justify-between gap-4 px-1">
              <div>
                <div className="text-[15px] font-semibold text-[#fffafc]">
                  {lightbox.title}
                </div>
                <div className="text-xs text-[#f7dce6]/65">
                  {lightbox.caption}
                </div>
              </div>
              <button
                type="button"
                onClick={() => setLightbox(null)}
                aria-label="Close preview"
                className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-white/20 bg-white/5 text-[#f7dce6] transition hover:bg-white/15 hover:rotate-90"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <img
              src={lightbox.src}
              alt={lightbox.title}
              className="mx-auto block max-h-[76vh] w-auto rounded-2xl border border-white/10"
            />
          </div>
        </div>
      )}
    </div>
  );
}
