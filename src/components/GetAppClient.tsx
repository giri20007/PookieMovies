"use client";

import React, { useEffect, useState } from "react";
import {
  ArrowUpRight,
  Download,
  Minus,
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

export function GetAppClient({ release }: GetAppClientProps) {
  const [galleryMode, setGalleryMode] = useState<"phone" | "tablet">("tablet");
  const [openFaq, setOpenFaq] = useState<number | null>(0);
  const [lightbox, setLightbox] = useState<ScreenItem | null>(null);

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
    <div className="min-h-screen w-full overflow-x-hidden text-[#1b0a12]">
      {/* Minimal Floating Top Navigation */}
      <header className="sticky top-4 z-40 px-4">
        <nav
          aria-label="Primary"
          className="mx-auto flex w-fit max-w-full items-center gap-1 sm:gap-2 rounded-full border border-white/15 bg-[#190910]/90 px-2.5 py-1.5 sm:px-3.5 shadow-[0_14px_38px_-8px_rgba(27,10,18,0.42)] backdrop-blur-xl"
        >
          <a
            href="#top"
            className="flex items-center px-2.5 font-display text-[17px] tracking-wide text-[#fffafc] leading-none"
          >
            Pk<span className="text-[#ff4d7c]">M</span>
          </a>

          <span className="h-4 w-px bg-white/15" aria-hidden="true" />

          <a
            href="#showcase"
            className="hidden sm:inline-flex rounded-full px-3 py-1.5 text-[12px] font-medium text-[#f7dce6]/75 transition hover:text-white"
          >
            Showcase
          </a>
          <a
            href="#gallery"
            className="rounded-full px-2.5 sm:px-3 py-1.5 text-[12px] font-medium text-[#f7dce6]/75 transition hover:text-white"
          >
            Screens
          </a>
          <a
            href="#install"
            className="rounded-full px-2.5 sm:px-3 py-1.5 text-[12px] font-medium text-[#f7dce6]/75 transition hover:text-white"
          >
            Install
          </a>

          <a
            href={release.downloadUrl}
            className="ml-1 inline-flex items-center gap-1.5 rounded-full bg-[#ff4d7c] px-3.5 sm:px-4 py-1.5 text-[12px] font-semibold text-white shadow-[0_6px_18px_-4px_rgba(255,77,124,0.65)] transition hover:bg-[#ff3b70] active:scale-[0.98]"
          >
            <Download className="h-3.5 w-3.5" strokeWidth={2.25} />
            <span>Download</span>
          </a>
        </nav>
      </header>

      {/* MONUMENTAL EDITORIAL HERO */}
      <section id="top" className="mx-auto max-w-6xl px-5 pt-14 sm:pt-20">
        <div className="mx-auto max-w-3xl text-center">
          <p className="inline-flex items-center gap-2.5 font-mono text-[11px] font-medium uppercase tracking-[0.2em] text-[#1b0a12]/60">
            <span className="h-1.5 w-1.5 rounded-full bg-[#ff4d7c]" />
            <span>Android APK</span>
            <span aria-hidden="true">/</span>
            <span>{release.version}</span>
            <span aria-hidden="true">/</span>
            <span>{release.sizeLabel}</span>
          </p>

          <h1 className="mt-5 font-display uppercase leading-[0.95] tracking-[0.005em] text-[#1b0a12] text-[clamp(3rem,8.5vw,5.75rem)]">
            Cinema nights,
            <br />
            tuned for <span className="text-[#ff4d7c]">Android.</span>
          </h1>

          <p className="mx-auto mt-6 max-w-xl text-[16px] sm:text-[18px] font-normal leading-[1.6] text-[#1b0a12]/68">
            WebAssembly playback, frame-synced Watch Together rooms with voice,
            and 4× parallel downloads — built cleanly into one tiny APK with no
            ads.
          </p>

          <div className="mt-9 flex flex-wrap items-center justify-center gap-4">
            <a
              href={release.downloadUrl}
              className="group inline-flex items-center gap-2.5 rounded-full border border-[#1b0a12]/80 bg-[#ff4d7c] px-7 py-3.5 text-[15px] font-semibold text-white shadow-[0_14px_30px_-8px_rgba(255,77,124,0.58),inset_0_1px_0_rgba(255,255,255,0.3)] transition hover:bg-[#f23d6f] hover:-translate-y-0.5 active:translate-y-0"
            >
              <Download className="h-4 w-4 transition-transform group-hover:translate-y-0.5" strokeWidth={2.25} />
              <span>Download APK · {release.version}</span>
            </a>

            <a
              href={release.releaseUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 rounded-full border border-[#1b0a12]/16 bg-[#fffafc]/70 px-6 py-3.5 text-[14px] font-medium text-[#1b0a12]/85 backdrop-blur transition hover:border-[#1b0a12]/35 hover:bg-[#fffafc]"
            >
              <span>Release notes</span>
              <ArrowUpRight className="h-4 w-4 opacity-65" />
            </a>
          </div>
        </div>

        {/* Staged Real-Product Studio Composition (Phone in front of Landscape Tablet) */}
        <div className="relative mx-auto mt-14 sm:mt-20 max-w-5xl pb-8 sm:pb-14">
          {/* Ambient rose plinth glow */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-10 bottom-2 top-16 rounded-[48px] bg-[#1b0a12]/[0.06] blur-3xl"
          />

          {/* Landscape Tablet Frame */}
          <div className="relative mx-auto w-full sm:w-[92%] sm:ml-auto rounded-[22px] sm:rounded-[30px] border border-white/25 bg-[#16080f] p-2 sm:p-3 shadow-[0_38px_80px_-24px_rgba(27,10,18,0.45),0_12px_24px_-10px_rgba(27,10,18,0.22)]">
            <div className="overflow-hidden rounded-[15px] sm:rounded-[20px] bg-[#1b0a12] ring-1 ring-white/10">
              <img
                src="/showcase/tablet-home.png"
                alt="PookieMovies featured hero screen in landscape"
                className="block w-full h-auto"
                fetchPriority="high"
              />
            </div>
          </div>

          {/* Foreground Phone Frame (cleanly staggered, zero crooked sticker overlap) */}
          <div className="relative mx-auto -mt-14 w-[56%] max-w-[238px] sm:absolute sm:bottom-0 sm:left-0 sm:mt-0 sm:w-[236px] rounded-[30px] border border-white/20 bg-[#14070d] p-2 shadow-[0_32px_68px_-16px_rgba(27,10,18,0.58),0_0_0_1px_rgba(27,10,18,0.3)]">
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
        </div>
      </section>

      {/* QUIET SPEC STRIP (hairlines, no boxes) */}
      <section className="mx-auto max-w-5xl px-5 py-10 sm:py-12">
        <div className="grid grid-cols-2 md:grid-cols-4 border-y border-[#1b0a12]/12 divide-y md:divide-y-0 md:divide-x divide-[#1b0a12]/12">
          {[
            { label: "Playback Engine", value: "movi.wasm" },
            { label: "Downloads", value: "4× Parallel" },
            { label: "Watch Together", value: "P2P + Voice" },
            { label: "Package Size", value: release.sizeLabel },
          ].map((stat) => (
            <div key={stat.label} className="px-4 py-6 text-center">
              <div className="font-display text-2xl sm:text-3xl tracking-wide text-[#1b0a12]">
                {stat.value}
              </div>
              <div className="mt-1 font-mono text-[10.5px] uppercase tracking-[0.16em] text-[#1b0a12]/55">
                {stat.label}
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* ALTERNATING EDITORIAL PRODUCT CHAPTERS (Deep Plum Velvet Band) */}
      <section
        id="showcase"
        className="mx-auto mt-6 max-w-[1340px] px-3 sm:px-5"
      >
        <div className="overflow-hidden rounded-[28px] sm:rounded-[38px] bg-[#16080f] px-6 py-16 sm:px-12 sm:py-24 text-[#fffafc] shadow-[0_32px_80px_-28px_rgba(27,10,18,0.5)]">
          <div className="mx-auto max-w-5xl space-y-20 sm:space-y-28">
            {/* Chapter 01 */}
            <div className="grid items-center gap-10 lg:grid-cols-12 lg:gap-14">
              <div className="lg:col-span-5">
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
              <div className="lg:col-span-7">
                <div className="overflow-hidden rounded-2xl border border-white/12 bg-[#1d0b13] shadow-[0_24px_56px_-18px_rgba(0,0,0,0.7)]">
                  <img
                    src="/showcase/tablet-rows.png"
                    alt="PookieMovies Top 10 and Trending rows"
                    loading="lazy"
                    className="block w-full h-auto"
                  />
                </div>
              </div>
            </div>

            <div className="h-px bg-white/10" aria-hidden="true" />

            {/* Chapter 02 */}
            <div className="grid items-center gap-10 lg:grid-cols-12 lg:gap-14">
              <div className="lg:col-span-7 order-2 lg:order-1">
                <div className="overflow-hidden rounded-2xl border border-white/12 bg-[#1d0b13] shadow-[0_24px_56px_-18px_rgba(0,0,0,0.7)]">
                  <img
                    src="/showcase/tablet-detail.png"
                    alt="PookieMovies title detail and quality selector"
                    loading="lazy"
                    className="block w-full h-auto"
                  />
                </div>
              </div>
              <div className="lg:col-span-5 order-1 lg:order-2">
                <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-[#ff8fb0]">
                  02 · Playback
                </p>
                <h2 className="mt-3 font-display text-4xl sm:text-5xl uppercase leading-[0.98] text-[#fffafc]">
                  Pick the exact release you want.
                </h2>
                <p className="mt-4 text-[15px] leading-[1.7] text-[#f7dce6]/72">
                  The built-in <code className="font-mono text-[#ffd1df]">movi.wasm</code>{" "}
                  engine detects codec compatibility automatically, reads{" "}
                  <span className="text-[#fffafc]">HEVC, DV, HDR, DS4K, and SDR</span>{" "}
                  badges directly from filenames, and handles Picture-in-Picture
                  playback cleanly on Android.
                </p>
                <p className="mt-4 font-mono text-[11px] text-[#f7dce6]/45">
                  Primary + fallback stream sources · Subtitles included
                </p>
              </div>
            </div>

            <div className="h-px bg-white/10" aria-hidden="true" />

            {/* Chapter 03 */}
            <div className="grid items-center gap-10 lg:grid-cols-12 lg:gap-14">
              <div className="lg:col-span-5">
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
                <div className="w-[46%] max-w-[230px] overflow-hidden rounded-[26px] border border-white/15 bg-[#0e0409] p-1.5 shadow-[0_24px_56px_-18px_rgba(0,0,0,0.75)]">
                  <div className="overflow-hidden rounded-[20px]">
                    <img
                      src="/showcase/mobile-rows.png"
                      alt="PookieMovies Android feed"
                      loading="lazy"
                      className="block w-full h-auto"
                    />
                  </div>
                </div>
                <div className="w-[54%] overflow-hidden rounded-2xl border border-white/12 bg-[#1d0b13] shadow-[0_24px_56px_-18px_rgba(0,0,0,0.7)]">
                  <img
                    src="/showcase/tablet-onboarding.png"
                    alt="PookieMovies profile onboarding screen"
                    loading="lazy"
                    className="block w-full h-auto"
                  />
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* GALLERY */}
      <section id="gallery" className="mx-auto max-w-6xl px-5 pt-24 sm:pt-28">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-5 mb-10">
          <div>
            <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-[#ff4d7c]">
              Screenshots
            </p>
            <h2 className="mt-2 font-display text-4xl sm:text-5xl uppercase leading-none text-[#1b0a12]">
              Look around inside.
            </h2>
          </div>

          <div className="inline-flex w-fit items-center gap-1 rounded-full border border-[#1b0a12]/12 bg-[#fffafc]/70 p-1 backdrop-blur">
            <button
              type="button"
              onClick={() => setGalleryMode("phone")}
              className={`inline-flex items-center gap-1.5 rounded-full px-4 py-1.5 text-[12px] font-semibold transition ${
                galleryMode === "phone"
                  ? "bg-[#1b0a12] text-[#fffafc]"
                  : "text-[#1b0a12]/65 hover:text-[#1b0a12]"
              }`}
            >
              <Smartphone className="h-3.5 w-3.5" />
              Phone
            </button>
            <button
              type="button"
              onClick={() => setGalleryMode("tablet")}
              className={`inline-flex items-center gap-1.5 rounded-full px-4 py-1.5 text-[12px] font-semibold transition ${
                galleryMode === "tablet"
                  ? "bg-[#1b0a12] text-[#fffafc]"
                  : "text-[#1b0a12]/65 hover:text-[#1b0a12]"
              }`}
            >
              <Tablet className="h-3.5 w-3.5" />
              Tablet
            </button>
          </div>
        </div>

        {galleryMode === "phone" ? (
          <div className="mx-auto grid max-w-3xl gap-8 sm:grid-cols-2">
            {activeScreens.map((shot) => (
              <button
                key={shot.src}
                type="button"
                onClick={() => setLightbox(shot)}
                className="group text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-[#ff4d7c] rounded-3xl"
              >
                <div className="mx-auto max-w-[270px] rounded-[34px] border border-white/25 bg-[#16080f] p-2 shadow-[0_28px_56px_-22px_rgba(27,10,18,0.45)] transition duration-500 group-hover:-translate-y-1.5">
                  <div className="overflow-hidden rounded-[26px]">
                    <img
                      src={shot.src}
                      alt={shot.title}
                      loading="lazy"
                      className="block w-full h-auto"
                    />
                  </div>
                </div>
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
            {activeScreens.map((shot) => (
              <button
                key={shot.src}
                type="button"
                onClick={() => setLightbox(shot)}
                className="group overflow-hidden rounded-[22px] border border-[#1b0a12]/10 bg-[#fffafc]/85 text-left shadow-[0_18px_42px_-22px_rgba(27,10,18,0.28)] transition duration-500 hover:-translate-y-1 hover:shadow-[0_26px_54px_-22px_rgba(27,10,18,0.36)] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#ff4d7c]"
              >
                <div className="overflow-hidden bg-[#16080f]">
                  <img
                    src={shot.src}
                    alt={shot.title}
                    loading="lazy"
                    className="block w-full h-auto transition-transform duration-700 group-hover:scale-[1.025]"
                  />
                </div>
                <div className="px-5 py-4">
                  <div className="text-[15px] font-semibold text-[#1b0a12]">
                    {shot.title}
                  </div>
                  <div className="mt-0.5 text-[13px] text-[#1b0a12]/60">
                    {shot.caption}
                  </div>
                </div>
              </button>
            ))}
          </div>
        )}
      </section>

      {/* INSTALL FLOW & RELEASE LEDGER */}
      <section id="install" className="mx-auto max-w-6xl px-5 pt-24 sm:pt-28">
        <div className="grid gap-14 lg:grid-cols-12 items-start">
          {/* Hairline Editorial Steps */}
          <div className="lg:col-span-7">
            <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-[#ff4d7c]">
              Installation
            </p>
            <h2 className="mt-2 font-display text-4xl sm:text-5xl uppercase leading-none text-[#1b0a12]">
              Ready in under a minute.
            </h2>

            <ol className="mt-9 divide-y divide-[#1b0a12]/14 border-y border-[#1b0a12]/14">
              <li className="flex items-start gap-6 py-6">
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

              <li className="flex items-start gap-6 py-6">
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

              <li className="flex items-start gap-6 py-6">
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
          </div>

          {/* Refined Release Ledger */}
          <aside className="lg:col-span-5 rounded-[24px] border border-[#1b0a12]/12 bg-[#fffafc]/88 p-6 sm:p-7 shadow-[0_24px_60px_-28px_rgba(27,10,18,0.28)] backdrop-blur">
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
                className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-[#ff4d7c] px-5 py-3 text-[14px] font-semibold text-white shadow-[0_12px_26px_-8px_rgba(255,77,124,0.55)] transition hover:bg-[#f23d6f]"
              >
                <Download className="h-4 w-4" strokeWidth={2.25} />
                Download {release.version}
              </a>
              <a
                href={release.releaseUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex w-full items-center justify-center gap-1.5 rounded-full border border-[#1b0a12]/14 px-5 py-2.5 text-[13px] font-medium text-[#1b0a12]/80 transition hover:border-[#1b0a12]/30 hover:text-[#1b0a12]"
              >
                <span>Open on GitHub</span>
                <ArrowUpRight className="h-3.5 w-3.5" />
              </a>
            </div>
          </aside>
        </div>
      </section>

      {/* MINIMAL HAIRLINE FAQ */}
      <section className="mx-auto max-w-3xl px-5 pt-24 sm:pt-28">
        <div className="mb-9">
          <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-[#ff4d7c]">
            Questions
          </p>
          <h2 className="mt-2 font-display text-4xl sm:text-5xl uppercase leading-none text-[#1b0a12]">
            Good to know.
          </h2>
        </div>

        <div className="divide-y divide-[#1b0a12]/14 border-y border-[#1b0a12]/14">
          {FAQS.map((item, idx) => {
            const isOpen = openFaq === idx;
            return (
              <div key={item.q}>
                <button
                  type="button"
                  onClick={() => setOpenFaq(isOpen ? null : idx)}
                  aria-expanded={isOpen}
                  className="flex w-full items-center justify-between gap-6 py-5 text-left"
                >
                  <span className="text-[15.5px] font-semibold text-[#1b0a12]">
                    {item.q}
                  </span>
                  <span className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-[#1b0a12]/15 text-[#1b0a12]/70">
                    {isOpen ? (
                      <Minus className="h-3.5 w-3.5" strokeWidth={2.25} />
                    ) : (
                      <Plus className="h-3.5 w-3.5" strokeWidth={2.25} />
                    )}
                  </span>
                </button>
                {isOpen && (
                  <p className="pb-5 pr-10 text-[14.5px] leading-[1.7] text-[#1b0a12]/70">
                    {item.a}
                  </p>
                )}
              </div>
            );
          })}
        </div>
      </section>

      {/* CLOSING CALL TO ACTION */}
      <section className="mx-auto max-w-5xl px-5 pt-24 sm:pt-28 pb-12">
        <div className="relative overflow-hidden rounded-[32px] bg-[#16080f] px-6 py-16 sm:px-14 sm:py-20 text-center text-[#fffafc] shadow-[0_32px_80px_-28px_rgba(27,10,18,0.52)]">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -top-28 left-1/2 -translate-x-1/2 h-64 w-[540px] rounded-full bg-[#ff4d7c]/25 blur-3xl"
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
              className="inline-flex items-center gap-2.5 rounded-full bg-[#ff4d7c] px-8 py-3.5 text-[15px] font-semibold text-white shadow-[0_14px_30px_-8px_rgba(255,77,124,0.65)] transition hover:bg-[#ff3b70] hover:-translate-y-0.5"
            >
              <Download className="h-4 w-4" strokeWidth={2.25} />
              Download PookieMovies.apk
            </a>
            <a
              href="https://github.com/giri20007/PookieMovies"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 rounded-full border border-white/20 px-6 py-3.5 text-[14px] font-medium text-[#f7dce6] transition hover:border-white/45 hover:bg-white/5"
            >
              <span>Source on GitHub</span>
              <ArrowUpRight className="h-4 w-4 opacity-70" />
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
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#11050b]/85 p-4 backdrop-blur-md"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="relative max-h-[92vh] w-full max-w-4xl overflow-auto rounded-3xl border border-white/15 bg-[#190910] p-3 sm:p-5 text-[#fffafc] shadow-2xl"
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
                className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-white/20 bg-white/5 text-[#f7dce6] transition hover:bg-white/15"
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
