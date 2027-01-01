"use client";

import React, { useState } from "react";
import { ArrowUp, ArrowUpRight, X } from "lucide-react";

interface PookieMHeaderProps {
  bowAnchorRef?: React.RefObject<HTMLSpanElement>;
}

export function PookieMHeader({ bowAnchorRef }: PookieMHeaderProps) {
  return (
    <div className="max-w-7xl mx-auto w-full flex items-center justify-center mb-2.5 sm:mb-5">
      <div
        aria-label="PookieM"
        className="font-display text-[34px] sm:text-5xl tracking-wide text-[#1b0a12] leading-none select-none"
      >
        {"PookieM".split("").map((ch, idx) =>
          ch === "P" ? (
            <span
              key={idx}
              className="pookiem-letter relative inline-block text-[#1b0a12]"
              style={{ animationDelay: `${idx * 65}ms` }}
            >
              P
              <span
                data-bat-hero-anchor="true"
                aria-hidden="true"
                className="absolute pointer-events-none"
                style={{
                  top: "-0.04em",
                  left: "-0.20em",
                  width: "0.54em",
                  height: "0.42em",
                }}
              />
            </span>
          ) : ch === "M" ? (
            <span
              key={idx}
              className="pookiem-letter relative inline-block text-[#ff4d7c]"
              style={{ animationDelay: `${idx * 65}ms` }}
            >
              M
              <span
                ref={bowAnchorRef}
                data-bow-hero-anchor="true"
                aria-hidden="true"
                className="absolute pointer-events-none"
                style={{
                  top: "-0.02em",
                  right: "-0.22em",
                  width: "0.54em",
                  height: "0.42em",
                }}
              />
            </span>
          ) : (
            <span
              key={idx}
              className="pookiem-letter"
              style={{ animationDelay: `${idx * 65}ms` }}
            >
              {ch}
            </span>
          )
        )}
      </div>
    </div>
  );
}

import { SantaCap } from "./WinterDecor";

interface PookieMFooterProps {
  bowAnchorRef?: React.RefObject<HTMLSpanElement>;
  tone?: "light" | "dark";
  holiday?: boolean;
  appInfo?: {
    version: string;
    sizeLabel: string;
    downloadUrl: string;
    releaseUrl: string;
  };
}

type FooterInfoTab = "dmca" | "support" | "privacy" | "terms";

const FOOTER_INFO: Record<
  FooterInfoTab,
  { title: string; points: string[] }
> = {
  dmca: {
    title: "DMCA & Content Notice",
    points: [
      "PookieM does not host, upload, or store any movies, episodes, or video files on its servers.",
      "All titles, artwork, and playable links are fetched dynamically from external public metadata and stream indexes.",
      "If you are a copyright owner and wish to have content removed, please submit a notice identifying the work and source link to the hosting provider or reach out through Support.",
    ],
  },
  support: {
    title: "Support & Help",
    points: [
      "Stream won't load? Try switching to another quality file on the movie page or inside the player.",
      "Using Watch Together? Make sure both partners stay on the same page to see live reactions, chat, and playback sync.",
      "For voice chat issues, allow microphone permission in your browser settings and refresh once.",
    ],
  },
  privacy: {
    title: "Privacy",
    points: [
      "No sign-up or personal account is required to browse or watch on PookieM.",
      "Your Saved list, playback progress, and room nickname are stored locally on your own device.",
      "Watch Together rooms only relay temporary session state (chat, playback time, and reactions) while a room is active.",
    ],
  },
  terms: {
    title: "Terms of Use",
    points: [
      "PookieM is provided as a personal media index and synchronized watch player for convenience.",
      "Users are responsible for ensuring that viewing or streaming third-party media complies with local laws.",
    ],
  },
};

export function PookieMFooter({
  bowAnchorRef,
  tone = "light",
  holiday = false,
  appInfo,
}: PookieMFooterProps) {
  const [openTab, setOpenTab] = useState<FooterInfoTab | null>(null);
  const activeInfo = openTab ? FOOTER_INFO[openTab] : null;
  const isDark = tone === "dark";

  const scrollToTop = () => {
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  return (
    <>
      <footer className="mx-auto w-full max-w-5xl px-4 sm:px-5 pt-14 pb-8 select-none">
        <div
          data-bow-perch
          data-bow-side="right"
          data-bow-dark={isDark ? "true" : "false"}
          className={`relative overflow-hidden rounded-[28px] border p-6 sm:p-10 transition-colors ${
            isDark
              ? "bg-[#421327] border-white/15 text-[#fff8fb] shadow-[0_24px_60px_-28px_rgba(0,0,0,0.65)]"
              : appInfo
              ? "bg-[#fffafc] border-[#220914]/10 text-[#220914] shadow-[0_24px_60px_-28px_rgba(27,10,18,0.28)]"
              : "bg-[#fffafc] border-2 border-[#1b0a12] text-[#1b0a12] shadow-[0_6px_0_#1b0a12,0_18px_36px_-18px_rgba(27,10,18,0.22)]"
          }`}
        >
          {/* Subtle top ambient accent strip */}
          <div
            aria-hidden="true"
            className={`pointer-events-none absolute inset-x-0 top-0 h-[3px] ${
              isDark
                ? "bg-gradient-to-r from-[#ff4d7c] via-[#ffa8c6] to-[#ff4d7c]/40"
                : "bg-gradient-to-r from-[#ff4d7c] via-[#ff92b0] to-transparent"
            }`}
          />

          <div className="grid gap-9 md:grid-cols-12 md:gap-8">
            {/* Brand column */}
            <div className={appInfo ? "md:col-span-5" : "md:col-span-6"}>
              <div
                aria-label="PookieM"
                className={`inline-flex items-baseline font-display text-4xl sm:text-5xl tracking-wide leading-none ${
                  isDark ? "text-[#fff8fb]" : "text-[#1b0a12]"
                }`}
              >
                <span className="relative inline-block">
                  {holiday && (
                    <SantaCap
                      className="absolute -top-[0.3em] -left-[0.18em] h-[0.52em] w-[0.64em]"
                      rotate={-18}
                    />
                  )}
                  P
                  <span
                    data-bat-footer-anchor="true"
                    aria-hidden="true"
                    className="absolute pointer-events-none"
                    style={{
                      top: "-0.04em",
                      left: "-0.20em",
                      width: "0.54em",
                      height: "0.42em",
                    }}
                  />
                </span>
                ookie
                <span
                  className={`relative inline-block ${
                    isDark ? "pkm-logo-m" : "text-[#ff4d7c]"
                  }`}
                >
                  M
                  <span
                    ref={bowAnchorRef}
                    data-bow-footer-anchor="true"
                    aria-hidden="true"
                    className="absolute pointer-events-none"
                    style={{
                      top: "-0.02em",
                      right: "-0.22em",
                      width: "0.54em",
                      height: "0.42em",
                    }}
                  />
                </span>
              </div>

              <p
                className={`mt-3.5 max-w-xs text-[13.5px] leading-relaxed ${
                  isDark ? "text-[#ffe6ef]/75" : "text-[#220914]/65"
                }`}
              >
                Ad-free movie nights, synced Watch Together rooms, and fast
                offline downloads built for Android phones and tablets.
              </p>

              <div className="mt-5 flex flex-wrap items-center gap-2">
                {appInfo ? (
                  <a
                    href={appInfo.downloadUrl}
                    className={`inline-flex items-center gap-2 rounded-full border px-3 py-1 font-mono text-[10.5px] font-semibold uppercase tracking-wider transition hover:-translate-y-0.5 ${
                      isDark
                        ? "border-[#ff9ec0]/35 bg-[#5a1c36] text-[#ffe6ef] hover:bg-[#ff4d7c] hover:border-[#ff4d7c] hover:text-white"
                        : "border-[#220914]/15 bg-[#fcebf1] text-[#220914] hover:bg-[#ff4d7c] hover:border-[#ff4d7c] hover:text-white"
                    }`}
                  >
                    <span className="h-1.5 w-1.5 rounded-full bg-[#22c55e]" />
                    Android {appInfo.version} · {appInfo.sizeLabel}
                  </a>
                ) : (
                  <span
                    className={`inline-flex items-center gap-2 rounded-full border px-3 py-1 font-mono text-[10.5px] font-semibold uppercase tracking-wider ${
                      isDark
                        ? "border-white/15 bg-white/5 text-[#ffe6ef]"
                        : "border-[#1b0a12]/15 bg-[#fcebf1] text-[#1b0a12]"
                    }`}
                  >
                    <span className="h-1.5 w-1.5 rounded-full bg-[#ff4d7c]" />
                    Zero ads · Personal media player
                  </span>
                )}
              </div>
            </div>

            {/* Explore column (shown on /get-app with real app anchors & GitHub links) */}
            {appInfo && (
              <div className="md:col-span-3">
                <p
                  className={`font-mono text-[10.5px] font-semibold uppercase tracking-[0.2em] ${
                    isDark ? "text-[#ff9ec0]" : "text-[#c8225a]"
                  }`}
                >
                  Explore
                </p>
                <ul className="mt-3.5 space-y-2.5 text-[13.5px]">
                  {[
                    { label: "Features", href: "#features" },
                    { label: "Screenshots", href: "#gallery" },
                    { label: "Install guide", href: "#install" },
                    {
                      label: "GitHub Releases",
                      href: appInfo.releaseUrl,
                      external: true,
                    },
                    {
                      label: "Source code",
                      href: "https://github.com/giri20007/PookieMovies",
                      external: true,
                    },
                  ].map((link) => (
                    <li key={link.label}>
                      <a
                        href={link.href}
                        target={link.external ? "_blank" : undefined}
                        rel={link.external ? "noopener noreferrer" : undefined}
                        className={`group inline-flex items-center gap-1 font-medium transition-colors ${
                          isDark
                            ? "text-[#ffe6ef]/80 hover:text-white"
                            : "text-[#220914]/75 hover:text-[#ff4d7c]"
                        }`}
                      >
                        <span>{link.label}</span>
                        {link.external && (
                          <ArrowUpRight className="h-3.5 w-3.5 opacity-60 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                        )}
                      </a>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {/* Info & Legal interactive column */}
            <div className={appInfo ? "md:col-span-4" : "md:col-span-6"}>
              <p
                className={`font-mono text-[10.5px] font-semibold uppercase tracking-[0.2em] ${
                  isDark ? "text-[#ff9ec0]" : "text-[#c8225a]"
                }`}
              >
                Help & Legal
              </p>
              <div
                className={`mt-3.5 grid gap-2 ${
                  appInfo ? "grid-cols-2" : "grid-cols-2 sm:grid-cols-2"
                }`}
              >
                {(
                  [
                    { id: "dmca", label: "DMCA", sub: "Notice" },
                    { id: "support", label: "Support", sub: "Quick help" },
                    { id: "privacy", label: "Privacy", sub: "Local data" },
                    { id: "terms", label: "Terms", sub: "Usage rules" },
                  ] as const
                ).map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setOpenTab(item.id)}
                    className={`group flex flex-col items-start rounded-2xl border px-3.5 py-2.5 text-left transition-all active:scale-[0.98] ${
                      isDark
                        ? "border-white/15 bg-[#350f20] hover:border-[#ff9ec0]/55 hover:bg-[#4e1830]"
                        : "border-[#220914]/10 bg-[#fcf3f7] hover:border-[#ff4d7c]/50 hover:bg-[#ffe8f1]"
                    }`}
                  >
                    <span
                      className={`text-[13px] font-semibold transition-colors ${
                        isDark
                          ? "text-[#fff8fb] group-hover:text-[#ffb4ce]"
                          : "text-[#220914] group-hover:text-[#c8225a]"
                      }`}
                    >
                      {item.label}
                    </span>
                    <span
                      className={`text-[11px] ${
                        isDark ? "text-[#ffe6ef]/60" : "text-[#220914]/55"
                      }`}
                    >
                      {item.sub}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Bottom utility bar */}
          <div
            className={`mt-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-t pt-5 text-[11.5px] ${
              isDark
                ? "border-white/15 text-[#ffe6ef]/60"
                : "border-[#220914]/10 text-[#220914]/55"
            }`}
          >
            <p className="leading-relaxed">
              © {new Date().getFullYear()} PookieM · Does not host or store any
              media files on its servers.
            </p>
            <button
              type="button"
              onClick={scrollToTop}
              className={`group inline-flex w-fit shrink-0 items-center gap-1.5 rounded-full border px-3.5 py-1.5 font-mono text-[10.5px] font-semibold uppercase tracking-wider transition active:scale-95 ${
                isDark
                  ? "border-white/20 bg-white/5 text-[#fff8fb] hover:border-[#ff9ec0]/60 hover:bg-[#ff4d7c] hover:text-white"
                  : "border-[#220914]/15 bg-[#fffafc] text-[#220914] hover:border-[#ff4d7c] hover:bg-[#ff4d7c] hover:text-white"
              }`}
            >
              <span>Back to top</span>
              <ArrowUp className="h-3 w-3 transition-transform group-hover:-translate-y-0.5" />
            </button>
          </div>
        </div>
      </footer>

      {activeInfo && openTab && (
        <div
          onClick={() => setOpenTab(null)}
          className="fixed inset-0 z-[95] bg-[#1b0a12]/70 backdrop-blur-sm flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className={`poster-unfold w-full max-w-md p-5 sm:p-6 space-y-4 relative text-left rounded-[22px] border ${
              isDark
                ? "bg-[#3b1023] border-white/15 text-[#fff8fb] shadow-2xl"
                : "grab-card"
            }`}
          >
            <div
              className={`flex items-center justify-between gap-3 pb-3 border-b ${
                isDark ? "border-white/15" : "border-[#1b0a12]/10"
              }`}
            >
              <h3
                className={`text-lg font-bold ${
                  isDark ? "text-[#fff8fb]" : "text-[#1b0a12]"
                }`}
              >
                {activeInfo.title}
              </h3>
              <button
                type="button"
                onClick={() => setOpenTab(null)}
                className={`p-1.5 rounded-full border transition-colors ${
                  isDark
                    ? "bg-[#4f1830] border-white/15 text-[#ffe6ef] hover:bg-[#ff4d7c] hover:text-white"
                    : "bg-[#fcebf1] border-[#1b0a12] hover:bg-[#ff4d7c] hover:text-[#fffafc]"
                }`}
                aria-label="Close"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="flex flex-wrap gap-1.5">
              {(
                [
                  { id: "dmca", label: "DMCA" },
                  { id: "support", label: "Support" },
                  { id: "privacy", label: "Privacy" },
                  { id: "terms", label: "Terms" },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setOpenTab(tab.id)}
                  className={`px-3 py-1 rounded-full text-xs font-bold border transition-colors ${
                    openTab === tab.id
                      ? isDark
                        ? "bg-[#ff4d7c] border-[#ff4d7c] text-[#fffafc]"
                        : "bg-[#ff4d7c] border-[#1b0a12] text-[#fffafc]"
                      : isDark
                      ? "bg-[#4f1830] border-white/15 text-[#ffe6ef]/85 hover:bg-[#611f3c]"
                      : "bg-[#fcebf1] border-[#1b0a12] text-[#1b0a12] hover:bg-[#fffafc]"
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            <ul
              className={`space-y-2.5 text-xs leading-relaxed ${
                isDark ? "text-[#ffe6ef]/85" : "text-[#1b0a12]/80"
              }`}
            >
              {activeInfo.points.map((pt, i) => (
                <li
                  key={i}
                  className={`p-3 rounded-2xl border ${
                    isDark
                      ? "bg-[#4a162d] border-white/10"
                      : "bg-[#fcebf1]/60 border-[#1b0a12]/15"
                  }`}
                >
                  {pt}
                </li>
              ))}
            </ul>
          </div>
        </div>
      )}
    </>
  );
}
