"use client";

import React, { useState } from "react";
import {
  ArrowDown,
  Check,
  ChevronDown,
  Download,
  ExternalLink,
  Layers,
  Mic,
  Play,
  ShieldCheck,
  Smartphone,
  Sparkles,
  Tablet,
  Users,
  X,
  Zap,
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

const MARQUEE_ITEMS = [
  "HEVC · DV · HDR READY",
  "WATCH TOGETHER P2P",
  "4× PARALLEL DOWNLOADS",
  "TINY ANDROID APK",
  "PICTURE-IN-PICTURE",
  "HTTPS-ONLY SHELL",
  "ZERO ADS · FREE",
  "BUILT-IN VOICE SYNC",
];

const PHONE_SCREENS = [
  {
    src: "/showcase/mobile-home.png",
    title: "Home & Featured Hero",
    caption: "Floating glass dock, hero carousel & one-tap Play",
  },
  {
    src: "/showcase/mobile-rows.png",
    title: "Top 10 & Trending Feed",
    caption: "Giant rank numerals, honest ratings & traveling bow",
  },
];

const TABLET_SCREENS = [
  {
    src: "/showcase/tablet-home.png",
    title: "Landscape Home",
    caption: "Full blush-silk linen weave & featured cinema card",
  },
  {
    src: "/showcase/tablet-rows.png",
    title: "Top 10 & Trending Carousels",
    caption: "Cross-row deduplicated discovery with live bow mascot",
  },
  {
    src: "/showcase/tablet-detail.png",
    title: "Title Detail & File Selector",
    caption: "Backdrops, metadata chips, trailers & quality rows",
  },
  {
    src: "/showcase/tablet-onboarding.png",
    title: "Profile Onboarding",
    caption: "Pick your avatar, mascot companion & favorite genres",
  },
];

const FAQS = [
  {
    q: "Why isn't PookieMovies on the Play Store?",
    a: "Shipping directly via GitHub Releases keeps updates instant, lightweight, and completely transparent. Every build is compiled automatically from public source code by GitHub Actions.",
  },
  {
    q: "Is the APK safe to install?",
    a: "Yes. The Android shell uses HTTPS-only transport (usesCleartextTraffic is disabled), disables cloud backup (allowBackup=false), requests no contacts/SMS/location permissions, and builds directly from the public repository.",
  },
  {
    q: "How do I update when a new version drops?",
    a: "Open the Releases link (or bookmark this page), download the latest PookieMovies.apk, and tap it to install right over your previous build.",
  },
  {
    q: "Why should I sign in with Email OTP inside the app?",
    a: "Android WebView blocks standard Google OAuth popups in embedded apps for security. Email OTP works smoothly inside the APK and keeps your watchlist synced across sessions.",
  },
];

function BowSticker({ className = "" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 64 46"
      fill="none"
      className={className}
      aria-hidden="true"
    >
      <path
        d="M32 21C22 7 7 11 9 23c2 11 16 7 23-2Z"
        fill="#ff4d7c"
        stroke="#1b0a12"
        strokeWidth="3.2"
        strokeLinejoin="round"
      />
      <path
        d="M32 21C42 7 57 11 55 23c-2 11-16 7-23-2Z"
        fill="#ff4d7c"
        stroke="#1b0a12"
        strokeWidth="3.2"
        strokeLinejoin="round"
      />
      <path
        d="M28 24 19 42l8-4 4 6 2-19Z"
        fill="#ff356b"
        stroke="#1b0a12"
        strokeWidth="2.8"
        strokeLinejoin="round"
      />
      <path
        d="M36 24l9 18-8-4-4 6-2-19Z"
        fill="#ff356b"
        stroke="#1b0a12"
        strokeWidth="2.8"
        strokeLinejoin="round"
      />
      <ellipse
        cx="32"
        cy="21"
        rx="7.5"
        ry="6.5"
        fill="#fffafc"
        stroke="#1b0a12"
        strokeWidth="3"
      />
      <circle cx="29.5" cy="21" r="1.3" fill="#1b0a12" />
      <circle cx="34.5" cy="21" r="1.3" fill="#1b0a12" />
    </svg>
  );
}

export function GetAppClient({ release }: GetAppClientProps) {
  const [galleryMode, setGalleryMode] = useState<"phone" | "tablet">("phone");
  const [openFaq, setOpenFaq] = useState<number | null>(0);
  const [lightbox, setLightbox] = useState<{
    src: string;
    title: string;
    caption: string;
  } | null>(null);
  const [installSwitchOn, setInstallSwitchOn] = useState(true);

  const activeScreens = galleryMode === "phone" ? PHONE_SCREENS : TABLET_SCREENS;

  return (
    <div className="min-h-screen w-full overflow-x-clip pb-12 text-[#1b0a12]">
      {/* Floating Plum-Ink Top Capsule (exact match to app nav) */}
      <header className="sticky top-3 sm:top-5 z-40 px-4">
        <nav
          aria-label="Primary"
          className="ink-capsule mx-auto flex w-fit max-w-full items-center gap-1.5 sm:gap-2 rounded-full px-2.5 py-2 sm:px-3.5"
        >
          <a
            href="#top"
            className="flex items-center gap-1 px-2.5 font-display text-lg tracking-wide text-[#fffafc] leading-none"
          >
            Pk<span className="text-[#ff4d7c]">M</span>
          </a>

          <span className="h-5 w-px bg-white/15" aria-hidden="true" />

          <a
            href="#features"
            className="hidden sm:inline-flex rounded-full px-3 py-1.5 font-mono text-[11px] font-bold uppercase tracking-wider text-[#f7dce6]/80 transition hover:bg-white/10 hover:text-white"
          >
            Features
          </a>
          <a
            href="#screens"
            className="rounded-full px-2.5 sm:px-3 py-1.5 font-mono text-[10px] sm:text-[11px] font-bold uppercase tracking-wider text-[#f7dce6]/80 transition hover:bg-white/10 hover:text-white"
          >
            Screens
          </a>
          <a
            href="#install"
            className="rounded-full px-2.5 sm:px-3 py-1.5 font-mono text-[10px] sm:text-[11px] font-bold uppercase tracking-wider text-[#f7dce6]/80 transition hover:bg-white/10 hover:text-white"
          >
            Install
          </a>

          <a
            href={release.downloadUrl}
            className="ink-capsule-pill ml-1 inline-flex items-center gap-1.5 rounded-full px-3.5 sm:px-4 py-1.5 font-mono text-[10px] sm:text-[11px] font-bold uppercase tracking-wider text-white transition hover:brightness-110 active:scale-95"
          >
            <Download className="h-3.5 w-3.5" strokeWidth={2.5} />
            Get APK
          </a>
        </nav>
      </header>

      {/* HERO SECTION */}
      <section
        id="top"
        className="mx-auto max-w-6xl px-5 pt-10 sm:pt-14 pb-12 sm:pb-16"
      >
        <div className="grid items-center gap-12 lg:grid-cols-12">
          {/* Left Copy Column */}
          <div className="lg:col-span-6 text-center lg:text-left">
            {/* Tilted sticker badges */}
            <div className="mb-5 flex flex-wrap items-center justify-center lg:justify-start gap-2.5">
              <span className="grab-sticker grab-float rounded-full bg-[#ff4d7c] px-3 py-1 text-[10px] sm:text-[11px] text-[#fffafc] -rotate-2">
                <span className="h-2 w-2 rounded-full bg-[#4ade80] ring-2 ring-[#1b0a12]" />
                Android {release.version}
              </span>
              <span className="grab-sticker rounded-full bg-[#fffafc] px-3 py-1 text-[10px] sm:text-[11px] text-[#1b0a12] rotate-1">
                {release.sizeLabel} APK
              </span>
              <span className="grab-sticker rounded-full bg-[#fcebf1] px-3 py-1 text-[10px] sm:text-[11px] text-[#1b0a12] -rotate-1">
                Zero Ads
              </span>
            </div>

            {/* PookieM Brand Wordmark */}
            <div className="mb-2 inline-flex items-baseline justify-center lg:justify-start font-display text-[36px] sm:text-[44px] leading-none tracking-wide text-[#1b0a12] select-none">
              {"PookieM".split("").map((ch, idx) => (
                <span
                  key={idx}
                  className={`pookiem-letter relative inline-block ${
                    ch === "M" ? "text-[#ff4d7c]" : "text-[#1b0a12]"
                  }`}
                  style={{ animationDelay: `${idx * 55}ms` }}
                >
                  {ch}
                  {ch === "M" && (
                    <BowSticker className="pointer-events-none absolute -top-2.5 -right-5 h-7 w-9 rotate-[14deg]" />
                  )}
                </span>
              ))}
            </div>

            {/* Giant Editorial Punchline */}
            <h1 className="font-display uppercase leading-[0.94] tracking-[0.01em] text-[#1b0a12] text-[clamp(3.2rem,9.5vw,5.4rem)]">
              Your movies,
              <br />
              living in{" "}
              <span className="relative inline-block text-[#ff4d7c]">
                your pocket.
                <svg
                  viewBox="0 0 280 18"
                  fill="none"
                  className="absolute -bottom-1 left-0 w-full h-3.5 sm:h-4 pointer-events-none"
                  aria-hidden="true"
                >
                  <path
                    d="M4 12 C 70 4, 200 16, 276 7"
                    stroke="#1b0a12"
                    strokeWidth="4.5"
                    strokeLinecap="round"
                  />
                </svg>
              </span>
            </h1>

            <p className="mx-auto lg:mx-0 mt-6 max-w-lg text-[16px] sm:text-[18px] font-medium leading-relaxed text-[#1b0a12]/75">
              Stream crisp releases with our WebAssembly player, sync Watch
              Together nights with voice, and grab files 4× faster — wrapped in
              one tiny Android app.
            </p>

            {/* Primary Tactile Buttons */}
            <div className="mt-8 flex flex-wrap items-center justify-center lg:justify-start gap-3.5">
              <a
                href={release.downloadUrl}
                className="grab-btn-hot inline-flex items-center gap-2.5 px-7 py-3.5 text-[15px] font-bold tracking-tight"
              >
                <Download className="h-5 w-5" strokeWidth={2.5} />
                Download APK · {release.version}
              </a>
              <a
                href="#install"
                className="grab-btn-paper inline-flex items-center gap-2 px-6 py-3.5 text-[14px] font-bold"
              >
                How to install
                <ArrowDown className="h-4 w-4" strokeWidth={2.5} />
              </a>
            </div>

            {/* Tiny release meta row */}
            <div className="mt-5 flex flex-wrap items-center justify-center lg:justify-start gap-x-4 gap-y-1 font-mono text-[11px] font-semibold uppercase tracking-wider text-[#1b0a12]/60">
              <span>Android 5.1+</span>
              <span>·</span>
              <span>Updated {release.publishedLabel}</span>
              <span>·</span>
              <a
                href={release.releaseUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="underline decoration-[#ff4d7c] decoration-2 underline-offset-2 hover:text-[#1b0a12]"
              >
                Release Notes
              </a>
            </div>
          </div>

          {/* Right Live Tilted Phone Mockup Fan */}
          <div className="lg:col-span-6 relative mx-auto w-full max-w-[460px] pt-4 pb-6">
            {/* Floating decorative bow sticker */}
            <BowSticker className="grab-float pointer-events-none absolute -top-2 right-2 sm:right-6 z-30 h-12 w-16 rotate-[16deg] drop-shadow-[0_4px_0_rgba(27,10,18,0.9)]" />

            {/* Left Back Phone */}
            <div className="pkm-phone-bob-slow hidden sm:block absolute left-0 top-12 z-10 w-[196px] -rotate-[10deg] rounded-[30px] border-[3px] border-[#1b0a12] bg-[#1b0a12] p-1.5 shadow-[0_18px_36px_rgba(27,10,18,0.28)] transition-transform duration-500 hover:-rotate-[6deg] hover:-translate-y-2">
              <div className="overflow-hidden rounded-[24px] bg-[#1d0b13]">
                <img
                  src="/showcase/mobile-rows.png"
                  alt="PookieMovies Top 10 and Trending on Android"
                  className="block w-full h-auto"
                />
              </div>
            </div>

            {/* Center Hero Phone */}
            <div className="pkm-phone-bob relative z-20 mx-auto sm:ml-auto sm:mr-10 w-[250px] sm:w-[272px] rotate-[2deg] rounded-[36px] border-[3.5px] border-[#1b0a12] bg-[#1b0a12] p-2 shadow-[6px_10px_0_#1b0a12,0_24px_48px_rgba(27,10,18,0.3)] transition-transform duration-500 hover:rotate-0 hover:-translate-y-1">
              {/* Notch pill */}
              <div
                className="mx-auto mb-1.5 h-1.5 w-14 rounded-full bg-white/20"
                aria-hidden="true"
              />
              <div className="overflow-hidden rounded-[28px] bg-[#1d0b13]">
                <img
                  src="/showcase/mobile-home.png"
                  alt="PookieMovies Android Home Screen"
                  className="block w-full h-auto"
                />
              </div>
            </div>

            {/* Bottom Floating Live Pill Sticker */}
            <div className="grab-sticker absolute -bottom-1 left-1/2 -translate-x-1/2 sm:left-6 sm:translate-x-0 z-30 rounded-full bg-[#fffafc] px-4 py-2 text-[11px] text-[#1b0a12] -rotate-2">
              <Play className="h-3.5 w-3.5 fill-[#ff4d7c] text-[#ff4d7c]" />
              Real Android Capture
            </div>
          </div>
        </div>
      </section>

      {/* BOLD MARQUEE TICKER TAPE */}
      <div
        className="pkm-marquee-wrap relative z-20 my-4 -mx-2 -rotate-[1.1deg] border-y-[2.5px] border-[#1b0a12] bg-[#1b0a12] py-3.5 text-[#fffafc] shadow-[0_8px_20px_rgba(27,10,18,0.2)] overflow-hidden"
        aria-hidden="true"
      >
        <div className="pkm-marquee-track font-display text-lg sm:text-xl uppercase tracking-[0.08em]">
          {[...MARQUEE_ITEMS, ...MARQUEE_ITEMS].map((item, i) => (
            <span key={i} className="inline-flex items-center gap-6 px-6">
              <span>{item}</span>
              <span className="text-[#ff4d7c] text-2xl leading-none">★</span>
            </span>
          ))}
        </div>
      </div>

      {/* BENTO FEATURE POSTERS */}
      <section id="features" className="mx-auto max-w-6xl px-5 pt-16 sm:pt-20">
        <div className="mb-9 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <span className="grab-sticker rounded-full bg-[#fffafc] px-3 py-1 text-[10px] text-[#1b0a12] mb-3">
              <Sparkles className="h-3 w-3 text-[#ff4d7c]" />
              Inside the App
            </span>
            <h2 className="font-display text-4xl sm:text-5xl uppercase leading-none text-[#1b0a12]">
              Built for movie nights.
            </h2>
          </div>
          <p className="max-w-sm text-sm font-medium text-[#1b0a12]/70">
            Every detail is tuned for phones and tablets — crisp playback, zero
            clutter, and real-time sync with your person.
          </p>
        </div>

        <div className="grid gap-5 md:grid-cols-12">
          {/* Card 1: WASM Player (Wide) */}
          <div className="grab-card md:col-span-7 p-6 sm:p-7 flex flex-col justify-between bg-[#fffafc]">
            <div>
              <div className="flex items-center justify-between gap-3 mb-4">
                <span className="font-mono text-[11px] font-bold uppercase tracking-widest text-[#ff4d7c]">
                  01 · Playback Engine
                </span>
                <span className="inline-flex h-10 w-10 items-center justify-center rounded-2xl border-2 border-[#1b0a12] bg-[#fcebf1]">
                  <Zap className="h-5 w-5 text-[#ff4d7c]" strokeWidth={2.5} />
                </span>
              </div>
              <h3 className="font-display text-3xl uppercase leading-tight text-[#1b0a12]">
                WebAssembly Player
              </h3>
              <p className="mt-2.5 text-sm sm:text-[15px] leading-relaxed text-[#1b0a12]/75 max-w-lg">
                Powered by <code className="font-mono font-bold text-[#1b0a12]">movi.wasm</code>{" "}
                with automatic quality &amp; codec badges parsed straight from
                file names, smart HEVC picking, subtitle loading, and a calm
                logo-only buffering state.
              </p>
            </div>
            <div className="mt-6 flex flex-wrap gap-2">
              {["4K HDR", "DV", "HEVC", "DS4K", "1080p", "SDR", "SUBTITLES"].map(
                (tag, idx) => (
                  <span
                    key={tag}
                    className={`rounded-full border-[1.5px] border-[#1b0a12] px-3 py-1 font-mono text-[10px] font-bold tracking-wider ${
                      idx === 0
                        ? "bg-[#ff4d7c] text-white"
                        : idx === 1
                        ? "bg-[#1b0a12] text-[#f7dce6]"
                        : "bg-[#fcebf1] text-[#1b0a12]"
                    }`}
                  >
                    {tag}
                  </span>
                )
              )}
            </div>
          </div>

          {/* Card 2: Watch Together */}
          <div className="grab-card md:col-span-5 p-6 sm:p-7 flex flex-col justify-between bg-[#1b0a12] text-[#fffafc]">
            <div>
              <div className="flex items-center justify-between gap-3 mb-4">
                <span className="font-mono text-[11px] font-bold uppercase tracking-widest text-[#ff8fb0]">
                  02 · Live Rooms
                </span>
                <span className="inline-flex h-10 w-10 items-center justify-center rounded-2xl border-2 border-[#f7dce6]/30 bg-[#ff4d7c]/20">
                  <Users className="h-5 w-5 text-[#ff8fb0]" strokeWidth={2.3} />
                </span>
              </div>
              <h3 className="font-display text-3xl uppercase leading-tight text-[#fffafc]">
                Watch Together
              </h3>
              <p className="mt-2.5 text-sm leading-relaxed text-[#f7dce6]/75">
                Start a private room and stay frame-synced over PeerJS P2P (with
                optional cloud relay fallback) plus lightweight voice chat.
              </p>
            </div>
            <div className="mt-6 flex items-center justify-between rounded-2xl border border-white/15 bg-white/5 px-4 py-3">
              <div className="flex items-center gap-2.5">
                <span className="h-2.5 w-2.5 rounded-full bg-[#4ade80] animate-pulse" />
                <span className="font-mono text-[11px] font-bold tracking-wider text-[#f7dce6]">
                  SYNCED · 2 IN ROOM
                </span>
              </div>
              <Mic className="h-4 w-4 text-[#ff8fb0]" />
            </div>
          </div>

          {/* Card 3: 4x Parallel Downloads */}
          <div className="grab-card md:col-span-5 p-6 sm:p-7 flex flex-col justify-between bg-[#fcebf1]">
            <div>
              <div className="flex items-center justify-between gap-3 mb-4">
                <span className="font-mono text-[11px] font-bold uppercase tracking-widest text-[#1b0a12]/70">
                  03 · Speed
                </span>
                <span className="inline-flex h-10 w-10 items-center justify-center rounded-2xl border-2 border-[#1b0a12] bg-[#fffafc]">
                  <Layers className="h-5 w-5 text-[#ff4d7c]" strokeWidth={2.4} />
                </span>
              </div>
              <h3 className="font-display text-3xl uppercase leading-tight text-[#1b0a12]">
                4× Parallel Downloads
              </h3>
              <p className="mt-2.5 text-sm leading-relaxed text-[#1b0a12]/75">
                Pulls four HTTP Range chunks in parallel through the
                authenticated proxy with optimized Blob assembly and pause/retry
                controls.
              </p>
            </div>
            <div className="mt-6 grid grid-cols-4 gap-1.5" aria-hidden="true">
              {[0, 1, 2, 3].map((i) => (
                <div
                  key={i}
                  className="h-3 overflow-hidden rounded-full border-[1.5px] border-[#1b0a12] bg-[#fffafc]"
                >
                  <div
                    className="pkm-chunk-bar h-full w-full bg-[#ff4d7c]"
                    style={{ animationDelay: `${i * 0.25}s` }}
                  />
                </div>
              ))}
            </div>
          </div>

          {/* Card 4: Android Shell & Security (Wide) */}
          <div className="grab-card md:col-span-7 p-6 sm:p-7 flex flex-col justify-between bg-[#fffafc]">
            <div>
              <div className="flex items-center justify-between gap-3 mb-4">
                <span className="font-mono text-[11px] font-bold uppercase tracking-widest text-[#ff4d7c]">
                  04 · Native Feel &amp; Privacy
                </span>
                <span className="inline-flex h-10 w-10 items-center justify-center rounded-2xl border-2 border-[#1b0a12] bg-[#e9fdef]">
                  <ShieldCheck
                    className="h-5 w-5 text-[#15803d]"
                    strokeWidth={2.5}
                  />
                </span>
              </div>
              <h3 className="font-display text-3xl uppercase leading-tight text-[#1b0a12]">
                Tiny, Hardened Android Shell
              </h3>
              <p className="mt-2.5 text-sm sm:text-[15px] leading-relaxed text-[#1b0a12]/75 max-w-xl">
                Built with Capacitor 6 in a clean {release.sizeLabel} package.
                Proper Android back-button navigation, Picture-in-Picture video,
                custom offline retry screen, HTTPS-only transport, and zero
                invasive permissions.
              </p>
            </div>
            <div className="mt-6 grid grid-cols-2 sm:grid-cols-4 gap-2.5 font-mono text-[10.5px] font-bold">
              {[
                ["HTTPS", "Only"],
                ["NO ADS", "Ever"],
                ["PiP", "Ready"],
                ["BACKUP", "Disabled"],
              ].map(([top, sub]) => (
                <div
                  key={top}
                  className="rounded-xl border-[1.5px] border-[#1b0a12] bg-[#fcebf1] px-3 py-2 text-center"
                >
                  <div className="text-[#1b0a12]">{top}</div>
                  <div className="text-[9.5px] font-semibold text-[#1b0a12]/60 uppercase">
                    {sub}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* INTERACTIVE SCREENSHOT GALLERY */}
      <section id="screens" className="mx-auto max-w-6xl px-5 pt-20 sm:pt-24">
        <div className="mb-8 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <span className="grab-sticker rounded-full bg-[#fffafc] px-3 py-1 text-[10px] text-[#1b0a12] mb-3">
              Real Captures
            </span>
            <h2 className="font-display text-4xl sm:text-5xl uppercase leading-none text-[#1b0a12]">
              Peek inside.
            </h2>
          </div>

          {/* Phone / Tablet Switcher using app's compact capsule */}
          <div className="ink-capsule-compact inline-flex w-fit items-center gap-1 rounded-full p-1">
            <button
              type="button"
              onClick={() => setGalleryMode("phone")}
              className={`inline-flex items-center gap-1.5 rounded-full px-4 py-2 font-mono text-[11px] font-bold uppercase tracking-wider transition ${
                galleryMode === "phone"
                  ? "ink-capsule-compact-pill text-white"
                  : "text-[#f7dce6]/75 hover:text-white"
              }`}
            >
              <Smartphone className="h-3.5 w-3.5" />
              Phone
            </button>
            <button
              type="button"
              onClick={() => setGalleryMode("tablet")}
              className={`inline-flex items-center gap-1.5 rounded-full px-4 py-2 font-mono text-[11px] font-bold uppercase tracking-wider transition ${
                galleryMode === "tablet"
                  ? "ink-capsule-compact-pill text-white"
                  : "text-[#f7dce6]/75 hover:text-white"
              }`}
            >
              <Tablet className="h-3.5 w-3.5" />
              Tablet
            </button>
          </div>
        </div>

        {galleryMode === "phone" ? (
          <div className="grid gap-6 sm:grid-cols-2 max-w-3xl mx-auto">
            {activeScreens.map((shot) => (
              <button
                key={shot.src}
                type="button"
                onClick={() => setLightbox(shot)}
                className="grab-card group p-4 text-left"
              >
                <div className="mx-auto max-w-[270px] overflow-hidden rounded-[26px] border-[3px] border-[#1b0a12] bg-[#1b0a12] p-1.5">
                  <div className="overflow-hidden rounded-[20px]">
                    <img
                      src={shot.src}
                      alt={shot.title}
                      className="block w-full h-auto transition-transform duration-500 group-hover:scale-[1.03]"
                    />
                  </div>
                </div>
                <div className="mt-4 px-1 text-center">
                  <div className="font-display text-xl uppercase text-[#1b0a12]">
                    {shot.title}
                  </div>
                  <div className="mt-0.5 text-xs font-medium text-[#1b0a12]/65">
                    {shot.caption}
                  </div>
                </div>
              </button>
            ))}
          </div>
        ) : (
          <div className="grid gap-5 sm:grid-cols-2">
            {activeScreens.map((shot) => (
              <button
                key={shot.src}
                type="button"
                onClick={() => setLightbox(shot)}
                className="grab-card group overflow-hidden text-left"
              >
                <div className="overflow-hidden border-b-2 border-[#1b0a12] bg-[#1d0b13]">
                  <img
                    src={shot.src}
                    alt={shot.title}
                    className="block w-full h-auto transition-transform duration-500 group-hover:scale-[1.03]"
                  />
                </div>
                <div className="px-5 py-4">
                  <div className="font-display text-xl uppercase text-[#1b0a12]">
                    {shot.title}
                  </div>
                  <div className="mt-0.5 text-xs font-medium text-[#1b0a12]/65">
                    {shot.caption}
                  </div>
                </div>
              </button>
            ))}
          </div>
        )}
      </section>

      {/* RELEASE TICKET & 3-STEP INSTALL GUIDE */}
      <section id="install" className="mx-auto max-w-6xl px-5 pt-20 sm:pt-24">
        <div className="grid gap-6 lg:grid-cols-12 items-start">
          {/* 3-Step Visual Install */}
          <div className="lg:col-span-7 space-y-4">
            <div className="mb-6">
              <span className="grab-sticker rounded-full bg-[#ff4d7c] px-3 py-1 text-[10px] text-[#fffafc] mb-3">
                3 Quick Steps
              </span>
              <h2 className="font-display text-4xl sm:text-5xl uppercase leading-none text-[#1b0a12]">
                Install in 30 seconds.
              </h2>
            </div>

            {/* Step 1 */}
            <div className="grab-card flex flex-col sm:flex-row sm:items-center gap-4 p-5">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border-2 border-[#1b0a12] bg-[#ff4d7c] font-display text-2xl text-white">
                01
              </div>
              <div className="flex-1">
                <h3 className="font-display text-2xl uppercase text-[#1b0a12]">
                  Download PookieMovies.apk
                </h3>
                <p className="mt-1 text-sm text-[#1b0a12]/70">
                  Grab the verified latest build ({release.version} ·{" "}
                  {release.sizeLabel}) straight from GitHub Releases.
                </p>
              </div>
              <a
                href={release.downloadUrl}
                className="grab-btn-hot shrink-0 px-4 py-2 text-xs font-bold inline-flex items-center gap-1.5"
              >
                <Download className="h-3.5 w-3.5" />
                Download
              </a>
            </div>

            {/* Step 2 (interactive Android toggle preview) */}
            <div className="grab-card flex flex-col sm:flex-row sm:items-center gap-4 p-5">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border-2 border-[#1b0a12] bg-[#fcebf1] font-display text-2xl text-[#1b0a12]">
                02
              </div>
              <div className="flex-1">
                <h3 className="font-display text-2xl uppercase text-[#1b0a12]">
                  Allow &ldquo;Install unknown apps&rdquo;
                </h3>
                <p className="mt-1 text-sm text-[#1b0a12]/70">
                  Tap the downloaded APK and toggle permission for your browser
                  or file manager when Android asks.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setInstallSwitchOn((v) => !v)}
                aria-label="Toggle demo Android install permission switch"
                className="flex shrink-0 items-center gap-2.5 rounded-full border-2 border-[#1b0a12] bg-[#fffafc] px-3 py-1.5"
              >
                <span className="font-mono text-[10px] font-bold uppercase text-[#1b0a12]/75">
                  {installSwitchOn ? "Allowed" : "Off"}
                </span>
                <span
                  className={`relative h-5 w-9 rounded-full border-[1.5px] border-[#1b0a12] transition-colors ${
                    installSwitchOn ? "bg-[#4ade80]" : "bg-[#e5d5dc]"
                  }`}
                >
                  <span
                    className={`absolute top-0.5 h-3.5 w-3.5 rounded-full border-[1.5px] border-[#1b0a12] bg-white transition-transform ${
                      installSwitchOn ? "translate-x-[16px]" : "translate-x-[2px]"
                    }`}
                  />
                </span>
              </button>
            </div>

            {/* Step 3 */}
            <div className="grab-card flex flex-col sm:flex-row sm:items-center gap-4 p-5">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border-2 border-[#1b0a12] bg-[#1b0a12] font-display text-2xl text-[#ff8fb0]">
                03
              </div>
              <div className="flex-1">
                <h3 className="font-display text-2xl uppercase text-[#1b0a12]">
                  Open &amp; Sign in with Email OTP
                </h3>
                <p className="mt-1 text-sm text-[#1b0a12]/70">
                  Enter your email to get a quick verification code, pick your
                  mascot companion, and press play.
                </p>
              </div>
              <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full border-2 border-[#1b0a12] bg-[#4ade80] text-[#1b0a12]">
                <Check className="h-5 w-5" strokeWidth={3} />
              </span>
            </div>
          </div>

          {/* Perforated APK Release Spec Ticket */}
          <div className="lg:col-span-5 grab-card overflow-hidden bg-[#fffafc]">
            <div className="bg-[#1b0a12] px-6 py-5 text-[#fffafc] flex items-center justify-between">
              <div>
                <div className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-[#ff8fb0]">
                  Release Ticket
                </div>
                <div className="font-display text-3xl uppercase leading-none mt-1">
                  PookieMovies.apk
                </div>
              </div>
              <span className="rounded-full border border-[#4ade80]/50 bg-[#4ade80]/15 px-3 py-1 font-mono text-[11px] font-bold text-[#bbf7d0]">
                {release.version}
              </span>
            </div>

            {/* Perforated dashed cut line */}
            <div className="relative flex items-center border-b-2 border-dashed border-[#1b0a12]/25 py-0">
              <span className="absolute -left-2.5 h-5 w-5 rounded-full border-2 border-[#1b0a12] bg-[#f5dae4]" />
              <span className="absolute -right-2.5 h-5 w-5 rounded-full border-2 border-[#1b0a12] bg-[#f5dae4]" />
            </div>

            <dl className="divide-y divide-[#1b0a12]/10 px-6 py-3 font-mono text-xs">
              {[
                ["Package ID", "com.pookiemovies.app"],
                ["Version", release.version],
                ["File Size", release.sizeLabel],
                ["Updated", release.publishedLabel],
                ["Min Android", "5.1+ (API 22)"],
                ["Target SDK", "Android 14 (API 34)"],
                ["Transport", "HTTPS Only"],
                ["License", "MIT Open Source"],
              ].map(([k, v]) => (
                <div key={k} className="flex items-center justify-between py-2.5 gap-3">
                  <dt className="uppercase tracking-wider text-[#1b0a12]/55 font-semibold">
                    {k}
                  </dt>
                  <dd className="text-right font-bold text-[#1b0a12] break-all">
                    {v}
                  </dd>
                </div>
              ))}
            </dl>

            <div className="px-6 pb-6 pt-2 flex flex-col gap-2.5">
              <a
                href={release.downloadUrl}
                className="grab-btn-hot w-full py-3 text-center text-sm font-bold inline-flex items-center justify-center gap-2"
              >
                <Download className="h-4 w-4" strokeWidth={2.5} />
                Download {release.version}
              </a>
              <a
                href={release.releaseUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="grab-btn-paper w-full py-2.5 text-center text-xs font-bold inline-flex items-center justify-center gap-1.5"
              >
                View on GitHub Releases
                <ExternalLink className="h-3.5 w-3.5" />
              </a>
            </div>
          </div>
        </div>
      </section>

      {/* FAQ ACCORDION */}
      <section className="mx-auto max-w-3xl px-5 pt-20 sm:pt-24">
        <div className="text-center mb-8">
          <span className="grab-sticker rounded-full bg-[#fffafc] px-3 py-1 text-[10px] text-[#1b0a12] mb-3">
            Quick Answers
          </span>
          <h2 className="font-display text-4xl sm:text-5xl uppercase leading-none text-[#1b0a12]">
            FAQ
          </h2>
        </div>

        <div className="space-y-3">
          {FAQS.map((item, idx) => {
            const isOpen = openFaq === idx;
            return (
              <div key={item.q} className="grab-card overflow-hidden">
                <button
                  type="button"
                  onClick={() => setOpenFaq(isOpen ? null : idx)}
                  className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left"
                >
                  <span className="font-bold text-[15px] text-[#1b0a12]">
                    {item.q}
                  </span>
                  <ChevronDown
                    className={`h-5 w-5 shrink-0 text-[#ff4d7c] transition-transform duration-200 ${
                      isOpen ? "rotate-180" : ""
                    }`}
                    strokeWidth={2.5}
                  />
                </button>
                {isOpen && (
                  <div className="border-t border-[#1b0a12]/10 bg-[#fcebf1]/60 px-5 py-4 text-sm leading-relaxed text-[#1b0a12]/80">
                    {item.a}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </section>

      {/* GRAND FINAL POSTER CTA */}
      <section className="mx-auto max-w-5xl px-5 pt-20 sm:pt-24">
        <div className="relative overflow-hidden rounded-[28px] border-[3px] border-[#1b0a12] bg-[#1b0a12] px-6 py-14 sm:px-12 sm:py-16 text-center text-[#fffafc] shadow-[0_10px_0_#ff4d7c,0_26px_54px_rgba(27,10,18,0.28)]">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -top-24 -left-24 h-72 w-72 rounded-full bg-[#ff4d7c]/30 blur-3xl"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -bottom-24 -right-24 h-72 w-72 rounded-full bg-[#f7dce6]/20 blur-3xl"
          />
          <BowSticker className="grab-float relative mx-auto mb-4 h-12 w-16" />
          <h2 className="relative font-display text-[clamp(2.5rem,7vw,4.5rem)] uppercase leading-[0.95] text-[#fffafc]">
            Ready for <span className="text-[#ff4d7c]">movie night?</span>
          </h2>
          <p className="relative mx-auto mt-4 max-w-md text-sm sm:text-base text-[#f7dce6]/80">
            One tiny download. Crisp playback, live Watch Together rooms, and
            fast parallel downloads right on your Android phone.
          </p>
          <div className="relative mt-8 flex flex-wrap items-center justify-center gap-3.5">
            <a
              href={release.downloadUrl}
              className="grab-btn-hot inline-flex items-center gap-2.5 px-8 py-4 text-base font-bold"
            >
              <Download className="h-5 w-5" strokeWidth={2.5} />
              Download PookieMovies.apk
            </a>
            <a
              href="https://github.com/giri20007/PookieMovies"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 rounded-full border-2 border-[#f7dce6]/35 bg-white/5 px-6 py-4 text-sm font-bold text-[#f7dce6] transition hover:border-[#f7dce6] hover:bg-white/10"
            >
              View GitHub Repo
              <ExternalLink className="h-4 w-4" />
            </a>
          </div>
        </div>
      </section>

      {/* Authentic PookieM Footer */}
      <div className="mt-10 px-5">
        <PookieMFooter />
      </div>

      {/* Screenshot Lightbox */}
      {lightbox && (
        <div
          role="dialog"
          aria-modal="true"
          onClick={() => setLightbox(null)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#1b0a12]/80 p-4 backdrop-blur-sm"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="relative max-h-[92vh] w-full max-w-4xl overflow-auto rounded-3xl border-[3px] border-[#1b0a12] bg-[#fffafc] p-3 sm:p-4 shadow-2xl"
          >
            <div className="mb-3 flex items-center justify-between gap-3 px-1">
              <div>
                <div className="font-display text-xl uppercase text-[#1b0a12]">
                  {lightbox.title}
                </div>
                <div className="text-xs text-[#1b0a12]/65">
                  {lightbox.caption}
                </div>
              </div>
              <button
                type="button"
                onClick={() => setLightbox(null)}
                aria-label="Close preview"
                className="inline-flex h-9 w-9 items-center justify-center rounded-full border-2 border-[#1b0a12] bg-[#fcebf1] text-[#1b0a12] hover:bg-[#ff4d7c] hover:text-white transition"
              >
                <X className="h-4 w-4" strokeWidth={2.5} />
              </button>
            </div>
            <img
              src={lightbox.src}
              alt={lightbox.title}
              className="mx-auto block max-h-[76vh] w-auto rounded-2xl border-2 border-[#1b0a12]"
            />
          </div>
        </div>
      )}
    </div>
  );
}
