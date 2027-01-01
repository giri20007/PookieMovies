"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import {
  ArrowUpRight,
  Download,
  Plus,
  Smartphone,
  Tablet,
  X,
} from "lucide-react";
import { PookieMFooter } from "./PookieMBrand";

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

/** Pointer-reactive 3D tilt wrapper with subtle specular sheen (desktop pointers only). */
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
      el.style.transform = `perspective(1100px) rotateX(${rx.toFixed(2)}deg) rotateY(${ry.toFixed(2)}deg) translate3d(0,-3px,0)`;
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
        "perspective(1100px) rotateX(0deg) rotateY(0deg) translate3d(0,0,0)";
    }
    if (sheenRef.current) {
      sheenRef.current.style.opacity = "0";
    }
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

export function GetAppClient({ release }: GetAppClientProps) {
  const [galleryMode, setGalleryMode] = useState<"phone" | "tablet">("tablet");
  const [openFaq, setOpenFaq] = useState<number | null>(0);
  const [lightbox, setLightbox] = useState<ScreenItem | null>(null);

  const progressBarRef = useRef<HTMLDivElement>(null);
  const tabletParallaxRef = useRef<HTMLDivElement>(null);
  const phoneParallaxRef = useRef<HTMLDivElement>(null);
  const rootRef = useRef<HTMLDivElement>(null);

  // Scroll-triggered reveals across the whole page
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
      { threshold: 0.14, rootMargin: "0px 0px -40px 0px" }
    );

    targets.forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, []);

  // Continuous 60fps scroll progress hairline + hero device depth parallax
  useEffect(() => {
    const reduced =
      typeof window !== "undefined" &&
      window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    if (reduced) return;

    let rafId = 0;
    const update = () => {
      rafId = 0;
      const y = window.scrollY || 0;
      const docHeight =
        document.documentElement.scrollHeight - window.innerHeight;
      const progress = docHeight > 0 ? Math.min(1, Math.max(0, y / docHeight)) : 0;

      if (progressBarRef.current) {
        progressBarRef.current.style.transform = `scaleX(${progress.toFixed(4)})`;
      }

      // Smooth depth parallax limited to the first ~900px of scroll
      const clamped = Math.min(900, Math.max(0, y));
      const tShift = -(clamped * 0.055);
      const tScale = 1 - clamped * 0.000035;
      const pShift = -(clamped * 0.145);

      if (tabletParallaxRef.current) {
        tabletParallaxRef.current.style.transform = `translate3d(0, ${tShift.toFixed(1)}px, 0) scale(${tScale.toFixed(4)})`;
      }
      if (phoneParallaxRef.current) {
        phoneParallaxRef.current.style.transform = `translate3d(0, ${pShift.toFixed(1)}px, 0)`;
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

  const activeScreens =
    galleryMode === "phone" ? PHONE_SCREENS : TABLET_SCREENS;

  return (
    <div ref={rootRef} className="min-h-screen w-full overflow-x-hidden text-[#1b0a12]">
      {/* Ultra-thin scroll reading progress bar */}
      <div
        aria-hidden="true"
        className="fixed inset-x-0 top-0 z-50 h-[2.5px] bg-transparent pointer-events-none"
      >
        <div
          ref={progressBarRef}
          className="h-full w-full origin-left bg-gradient-to-r from-[#ff4d7c] via-[#ff7ea1] to-[#1b0a12]"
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
            Showcase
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

          <a
            href={release.downloadUrl}
            className="pkm-sheen ml-1 inline-flex items-center gap-1.5 rounded-full bg-[#ff4d7c] px-3.5 sm:px-4 py-1.5 text-[12px] font-semibold text-white shadow-[0_6px_18px_-4px_rgba(255,77,124,0.65)] transition hover:bg-[#ff3b70] active:scale-[0.97]"
          >
            <Download className="h-3.5 w-3.5" strokeWidth={2.25} />
            <span>Download</span>
          </a>
        </nav>
      </header>

      {/* MONUMENTAL EDITORIAL HERO */}
      <section id="top" className="relative mx-auto max-w-6xl px-5 pt-14 sm:pt-20">
        {/* Soft drifting ambient cinema glow */}
        <div
          aria-hidden="true"
          className="pkm-ambient-orb pointer-events-none absolute left-[10%] top-8 h-72 w-72 rounded-full bg-[#ff4d7c]/[0.14] blur-3xl"
        />
        <div
          aria-hidden="true"
          className="pkm-ambient-orb-rev pointer-events-none absolute right-[8%] top-40 h-80 w-80 rounded-full bg-[#fffafc]/70 blur-3xl"
        />

        <div className="relative mx-auto max-w-3xl text-center">
          <p
            className="pkm-enter inline-flex items-center gap-2.5 font-mono text-[11px] font-medium uppercase tracking-[0.2em] text-[#1b0a12]/60"
            style={{ animationDelay: "60ms" }}
          >
            <span className="relative flex h-2 w-2 items-center justify-center">
              <span className="pkm-live-ring absolute inline-flex h-full w-full rounded-full bg-[#ff4d7c]" />
              <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-[#ff4d7c]" />
            </span>
            <span>Android APK</span>
            <span aria-hidden="true">/</span>
            <span>{release.version}</span>
            <span aria-hidden="true">/</span>
            <span>{release.sizeLabel}</span>
          </p>

          <h1 className="mt-5 font-display uppercase leading-[0.96] tracking-[0.005em] text-[#1b0a12] text-[clamp(3rem,8.5vw,5.75rem)]">
            <span className="block overflow-hidden pb-1">
              <span className="pkm-mask-line" style={{ animationDelay: "120ms" }}>
                Cinema nights,
              </span>
            </span>
            <span className="block overflow-hidden pb-1">
              <span className="pkm-mask-line" style={{ animationDelay: "220ms" }}>
                tuned for <span className="text-[#ff4d7c]">Android.</span>
              </span>
            </span>
          </h1>

          <p
            className="pkm-enter mx-auto mt-6 max-w-xl text-[16px] sm:text-[18px] font-normal leading-[1.6] text-[#1b0a12]/68"
            style={{ animationDelay: "320ms" }}
          >
            WebAssembly playback, frame-synced Watch Together rooms with voice,
            and 4× parallel downloads — built cleanly into one tiny APK with no
            ads.
          </p>

          <div
            className="pkm-enter mt-9 flex flex-wrap items-center justify-center gap-4"
            style={{ animationDelay: "410ms" }}
          >
            <a
              href={release.downloadUrl}
              className="pkm-sheen group inline-flex items-center gap-2.5 rounded-full border border-[#1b0a12]/80 bg-[#ff4d7c] px-7 py-3.5 text-[15px] font-semibold text-white shadow-[0_14px_30px_-8px_rgba(255,77,124,0.58),inset_0_1px_0_rgba(255,255,255,0.3)] transition hover:bg-[#f23d6f] hover:-translate-y-0.5 active:translate-y-0"
            >
              <Download
                className="h-4 w-4 transition-transform duration-300 group-hover:translate-y-0.5"
                strokeWidth={2.25}
              />
              <span>Download APK · {release.version}</span>
            </a>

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
        </div>

        {/* Staged Real-Product Studio Composition with live scroll parallax + 3D tilt */}
        <div className="relative mx-auto mt-14 sm:mt-20 max-w-5xl pb-8 sm:pb-16">
          {/* Landscape Tablet Frame */}
          <div
            ref={tabletParallaxRef}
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

          {/* Foreground Phone Frame (parallax depth + gentle breathing float + 3D tilt) */}
          <div
            ref={phoneParallaxRef}
            className="pkm-device-enter relative mx-auto -mt-14 w-[56%] max-w-[238px] sm:absolute sm:bottom-0 sm:left-0 sm:mt-0 sm:w-[236px]"
            style={{ animationDelay: "620ms", willChange: "transform" }}
          >
            <div className="pkm-gentle-float">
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

      {/* QUIET SPEC STRIP (hairlines drawing across + staggered rise) */}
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

      {/* ALTERNATING EDITORIAL PRODUCT CHAPTERS (Deep Plum Velvet Band) */}
      <section
        id="showcase"
        className="mx-auto mt-6 max-w-[1340px] px-3 sm:px-5"
      >
        <div className="relative overflow-hidden rounded-[28px] sm:rounded-[38px] bg-[#16080f] px-6 py-16 sm:px-12 sm:py-24 text-[#fffafc] shadow-[0_32px_80px_-28px_rgba(27,10,18,0.5)]">
          {/* Drifting dark-stage ambient spotlights */}
          <div
            aria-hidden="true"
            className="pkm-ambient-orb pointer-events-none absolute -top-24 -left-24 h-96 w-96 rounded-full bg-[#ff4d7c]/[0.12] blur-3xl"
          />
          <div
            aria-hidden="true"
            className="pkm-ambient-orb-rev pointer-events-none absolute -bottom-24 -right-24 h-96 w-96 rounded-full bg-[#f7dce6]/[0.07] blur-3xl"
          />

          <div className="relative mx-auto max-w-5xl space-y-20 sm:space-y-28">
            {/* Chapter 01 */}
            <div className="grid items-center gap-10 lg:grid-cols-12 lg:gap-14">
              <div className="pkm-rv-left lg:col-span-5">
                <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-[#ff8fb0]">
                  01 · Discovery
                </p>
                <h2 className="mt-3 font-display text-4xl sm:text-5xl uppercase leading-[0.98] text-[#fffafc]">
                  Every row stays fresh.
                </h2>
                <p className="mt-4 text-[15px] leading-[1.7] text-[#f7dce6]/72">
                  Top 10, Trending, New Movies, and Series pull from dedicated
                  catalog pages and deduplicate across the entire home screen —
                  so the same poster never repeats row after row.
                </p>
                <p className="mt-4 font-mono text-[11px] text-[#f7dce6]/45">
                  TMDB artwork · Honest ratings · Zero clutter
                </p>
              </div>
              <div className="pkm-rv-scale lg:col-span-7" style={{ transitionDelay: "90ms" }}>
                <TiltFrame maxTilt={4} className="rounded-2xl">
                  <div className="overflow-hidden rounded-2xl border border-white/12 bg-[#1d0b13] shadow-[0_24px_56px_-18px_rgba(0,0,0,0.7)]">
                    <img
                      src="/showcase/tablet-rows.png"
                      alt="PookieMovies Top 10 and Trending rows"
                      loading="lazy"
                      className="block w-full h-auto"
                    />
                  </div>
                </TiltFrame>
              </div>
            </div>

            <div className="pkm-line-draw h-px bg-white/12" aria-hidden="true" />

            {/* Chapter 02 */}
            <div className="grid items-center gap-10 lg:grid-cols-12 lg:gap-14">
              <div
                className="pkm-rv-scale lg:col-span-7 order-2 lg:order-1"
                style={{ transitionDelay: "90ms" }}
              >
                <TiltFrame maxTilt={4} className="rounded-2xl">
                  <div className="overflow-hidden rounded-2xl border border-white/12 bg-[#1d0b13] shadow-[0_24px_56px_-18px_rgba(0,0,0,0.7)]">
                    <img
                      src="/showcase/tablet-detail.png"
                      alt="PookieMovies title detail and quality selector"
                      loading="lazy"
                      className="block w-full h-auto"
                    />
                  </div>
                </TiltFrame>
              </div>
              <div className="pkm-rv-right lg:col-span-5 order-1 lg:order-2">
                <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-[#ff8fb0]">
                  02 · Playback
                </p>
                <h2 className="mt-3 font-display text-4xl sm:text-5xl uppercase leading-[0.98] text-[#fffafc]">
                  Pick the exact release you want.
                </h2>
                <p className="mt-4 text-[15px] leading-[1.7] text-[#f7dce6]/72">
                  The built-in{" "}
                  <code className="font-mono text-[#ffd1df]">movi.wasm</code>{" "}
                  engine detects codec compatibility automatically, reads{" "}
                  <span className="text-[#fffafc]">
                    HEVC, DV, HDR, DS4K, and SDR
                  </span>{" "}
                  badges directly from filenames, and handles Picture-in-Picture
                  playback cleanly on Android.
                </p>
                <p className="mt-4 font-mono text-[11px] text-[#f7dce6]/45">
                  Primary + fallback stream sources · Subtitles included
                </p>
              </div>
            </div>

            <div className="pkm-line-draw h-px bg-white/12" aria-hidden="true" />

            {/* Chapter 03 */}
            <div className="grid items-center gap-10 lg:grid-cols-12 lg:gap-14">
              <div className="pkm-rv-left lg:col-span-5">
                <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-[#ff8fb0]">
                  03 · Shared &amp; Offline
                </p>
                <h2 className="mt-3 font-display text-4xl sm:text-5xl uppercase leading-[0.98] text-[#fffafc]">
                  Made for two. Built to travel.
                </h2>
                <p className="mt-4 text-[15px] leading-[1.7] text-[#f7dce6]/72">
                  Host a private Watch Together room synced over PeerJS P2P with
                  lightweight voice chat and optional cloud relay fallback. Need
                  a title offline? Our authenticated download proxy splits files
                  into 4 parallel Range streams with pause and retry support.
                </p>
                <p className="mt-4 font-mono text-[11px] text-[#f7dce6]/45">
                  HTTPS-only · Zero ads · Hardware back-button support
                </p>
              </div>
              <div className="lg:col-span-7 flex items-center justify-center gap-5 sm:gap-7">
                <div
                  className="pkm-rv-scale w-[46%] max-w-[230px]"
                  style={{ transitionDelay: "70ms" }}
                >
                  <TiltFrame maxTilt={5.5} className="rounded-[26px]">
                    <div className="overflow-hidden rounded-[26px] border border-white/15 bg-[#0e0409] p-1.5 shadow-[0_24px_56px_-18px_rgba(0,0,0,0.75)]">
                      <div className="overflow-hidden rounded-[20px]">
                        <img
                          src="/showcase/mobile-rows.png"
                          alt="PookieMovies Android feed"
                          loading="lazy"
                          className="block w-full h-auto"
                        />
                      </div>
                    </div>
                  </TiltFrame>
                </div>
                <div
                  className="pkm-rv-scale w-[54%]"
                  style={{ transitionDelay: "180ms" }}
                >
                  <TiltFrame maxTilt={4} className="rounded-2xl">
                    <div className="overflow-hidden rounded-2xl border border-white/12 bg-[#1d0b13] shadow-[0_24px_56px_-18px_rgba(0,0,0,0.7)]">
                      <img
                        src="/showcase/tablet-onboarding.png"
                        alt="PookieMovies profile onboarding screen"
                        loading="lazy"
                        className="block w-full h-auto"
                      />
                    </div>
                  </TiltFrame>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* GALLERY */}
      <section id="gallery" className="mx-auto max-w-6xl px-5 pt-24 sm:pt-28">
        <div className="pkm-rv flex flex-col sm:flex-row sm:items-end justify-between gap-5 mb-10">
          <div>
            <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-[#ff4d7c]">
              Screenshots
            </p>
            <h2 className="mt-2 font-display text-4xl sm:text-5xl uppercase leading-none text-[#1b0a12]">
              Look around inside.
            </h2>
          </div>

          <div className="relative inline-flex w-fit items-center gap-1 rounded-full border border-[#1b0a12]/12 bg-[#fffafc]/75 p-1 backdrop-blur shadow-sm">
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

      {/* INSTALL FLOW & RELEASE LEDGER */}
      <section id="install" className="mx-auto max-w-6xl px-5 pt-24 sm:pt-28">
        <div className="grid gap-14 lg:grid-cols-12 items-start">
          {/* Hairline Editorial Steps */}
          <div className="lg:col-span-7">
            <div className="pkm-rv">
              <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-[#ff4d7c]">
                Installation
              </p>
              <h2 className="mt-2 font-display text-4xl sm:text-5xl uppercase leading-none text-[#1b0a12]">
                Ready in under a minute.
              </h2>
            </div>

            <div className="pkm-line-draw mt-9 h-px bg-[#1b0a12]/16" />
            <ol className="divide-y divide-[#1b0a12]/14">
              <li
                className="pkm-rv flex items-start gap-6 py-6"
                style={{ transitionDelay: "70ms" }}
              >
                <span className="font-mono text-xs font-semibold text-[#ff4d7c] pt-1">
                  01
                </span>
                <div>
                  <h3 className="text-lg font-semibold text-[#1b0a12]">
                    Download the latest APK
                  </h3>
                  <p className="mt-1.5 text-[14.5px] leading-relaxed text-[#1b0a12]/68">
                    Tap any Download button to fetch{" "}
                    <code className="font-mono text-[13px] text-[#1b0a12]">
                      PookieMovies.apk
                    </code>{" "}
                    ({release.version} · {release.sizeLabel}) directly from
                    GitHub Releases.
                  </p>
                </div>
              </li>

              <li
                className="pkm-rv flex items-start gap-6 py-6"
                style={{ transitionDelay: "150ms" }}
              >
                <span className="font-mono text-xs font-semibold text-[#ff4d7c] pt-1">
                  02
                </span>
                <div>
                  <h3 className="text-lg font-semibold text-[#1b0a12]">
                    Confirm Android install permission
                  </h3>
                  <p className="mt-1.5 text-[14.5px] leading-relaxed text-[#1b0a12]/68">
                    Open the file and enable{" "}
                    <span className="font-medium text-[#1b0a12]">
                      Install unknown apps
                    </span>{" "}
                    for your browser or file manager if Android prompts you.
                  </p>
                </div>
              </li>

              <li
                className="pkm-rv flex items-start gap-6 py-6"
                style={{ transitionDelay: "230ms" }}
              >
                <span className="font-mono text-xs font-semibold text-[#ff4d7c] pt-1">
                  03
                </span>
                <div>
                  <h3 className="text-lg font-semibold text-[#1b0a12]">
                    Sign in with Email OTP
                  </h3>
                  <p className="mt-1.5 text-[14.5px] leading-relaxed text-[#1b0a12]/68">
                    Enter your email for a one-time code, finish onboarding, and
                    start watching with your watchlist synced automatically.
                  </p>
                </div>
              </li>
            </ol>
            <div className="pkm-line-draw h-px bg-[#1b0a12]/16" />
          </div>

          {/* Refined Release Ledger */}
          <aside
            className="pkm-rv-scale lg:col-span-5"
            style={{ transitionDelay: "140ms" }}
          >
            <div className="rounded-[24px] border border-[#1b0a12]/12 bg-[#fffafc]/88 p-6 sm:p-7 shadow-[0_24px_60px_-28px_rgba(27,10,18,0.28)] backdrop-blur transition duration-500 hover:shadow-[0_32px_70px_-26px_rgba(27,10,18,0.34)]">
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
                <a
                  href={release.downloadUrl}
                  className="pkm-sheen inline-flex w-full items-center justify-center gap-2 rounded-full bg-[#ff4d7c] px-5 py-3 text-[14px] font-semibold text-white shadow-[0_12px_26px_-8px_rgba(255,77,124,0.55)] transition hover:bg-[#f23d6f] hover:-translate-y-0.5 active:translate-y-0"
                >
                  <Download className="h-4 w-4" strokeWidth={2.25} />
                  Download {release.version}
                </a>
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
          </aside>
        </div>
      </section>

      {/* MINIMAL HAIRLINE FAQ with silky height transition */}
      <section className="mx-auto max-w-3xl px-5 pt-24 sm:pt-28">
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
                <div className="pkm-acc-body" data-open={isOpen ? "true" : "false"}>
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

      {/* CLOSING CALL TO ACTION */}
      <section className="mx-auto max-w-5xl px-5 pt-24 sm:pt-28 pb-12">
        <div className="pkm-rv-scale relative overflow-hidden rounded-[32px] bg-[#16080f] px-6 py-16 sm:px-14 sm:py-20 text-center text-[#fffafc] shadow-[0_32px_80px_-28px_rgba(27,10,18,0.52)]">
          <div
            aria-hidden="true"
            className="pkm-ambient-orb pointer-events-none absolute -top-28 left-1/2 -translate-x-1/2 h-64 w-[540px] rounded-full bg-[#ff4d7c]/28 blur-3xl"
          />
          <p className="relative font-mono text-[11px] uppercase tracking-[0.22em] text-[#ff8fb0]">
            PookieMovies · {release.version}
          </p>
          <h2 className="relative mt-4 font-display text-[clamp(2.5rem,7vw,4.5rem)] uppercase leading-[0.95]">
            Press play tonight.
          </h2>
          <p className="relative mx-auto mt-4 max-w-md text-[15px] leading-relaxed text-[#f7dce6]/72">
            Free, lightweight, and built without ads for phones and tablets.
          </p>
          <div className="relative mt-9 flex flex-wrap items-center justify-center gap-4">
            <a
              href={release.downloadUrl}
              className="pkm-sheen group inline-flex items-center gap-2.5 rounded-full bg-[#ff4d7c] px-8 py-3.5 text-[15px] font-semibold text-white shadow-[0_14px_30px_-8px_rgba(255,77,124,0.65)] transition hover:bg-[#ff3b70] hover:-translate-y-0.5 active:translate-y-0"
            >
              <Download
                className="h-4 w-4 transition-transform duration-300 group-hover:translate-y-0.5"
                strokeWidth={2.25}
              />
              Download PookieMovies.apk
            </a>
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
