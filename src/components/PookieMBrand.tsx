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
      <footer
        className={`w-full border-t select-none ${
          isDark ? "border-white/15" : "border-[#220914]/10"
        }`}
      >
        <div
          data-bow-perch
          data-bow-side="right"
          data-bow-dark={isDark ? "true" : "false"}
          className="mx-auto max-w-6xl px-5 sm:px-6 pt-14 pb-10"
        >
          <div className="grid gap-10 md:grid-cols-12">
            {/* Brand summary */}
            <div className={appInfo ? "md:col-span-5" : "md:col-span-6"}>
              <div
                aria-label="PookieM"
                className={`inline-flex items-baseline font-display text-3xl sm:text-4xl tracking-wide leading-none ${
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
                className={`mt-3 max-w-xs text-[13.5px] leading-relaxed ${
                  isDark ? "text-[#ffe6ef]/70" : "text-[#220914]/65"
                }`}
              >
                Ad-free Android media player with synced Watch Together rooms
                and offline downloads.
              </p>

              {appInfo && (
                <p
                  className={`mt-3 font-mono text-[11px] uppercase tracking-[0.14em] ${
                    isDark ? "text-[#ff9ec0]" : "text-[#220914]/50"
                  }`}
                >
                  Latest · {appInfo.version} ({appInfo.sizeLabel})
                </p>
              )}
            </div>

            {/* Clean typographic columns */}
            {appInfo ? (
              <>
                <div className="md:col-span-2">
                  <h3
                    className={`text-[12px] font-semibold uppercase tracking-[0.14em] ${
                      isDark ? "text-[#fff8fb]" : "text-[#220914]"
                    }`}
                  >
                    App
                  </h3>
                  <ul className="mt-4 space-y-2.5 text-[13.5px]">
                    {[
                      { label: "Features", href: "#features" },
                      { label: "Screenshots", href: "#gallery" },
                      { label: "Install Guide", href: "#install" },
                      { label: "Download APK", href: appInfo.downloadUrl },
                    ].map((link) => (
                      <li key={link.label}>
                        <a
                          href={link.href}
                          className={`transition-colors ${
                            isDark
                              ? "text-[#ffe6ef]/70 hover:text-white"
                              : "text-[#220914]/65 hover:text-[#c8225a]"
                          }`}
                        >
                          {link.label}
                        </a>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="md:col-span-3">
                  <h3
                    className={`text-[12px] font-semibold uppercase tracking-[0.14em] ${
                      isDark ? "text-[#fff8fb]" : "text-[#220914]"
                    }`}
                  >
                    Project
                  </h3>
                  <ul className="mt-4 space-y-2.5 text-[13.5px]">
                    {[
                      {
                        label: "GitHub Repository",
                        href: "https://github.com/giri20007/PookieMovies",
                      },
                      {
                        label: "Release Notes",
                        href: appInfo.releaseUrl,
                      },
                      {
                        label: "Report an Issue",
                        href: "https://github.com/giri20007/PookieMovies/issues",
                      },
                    ].map((link) => (
                      <li key={link.label}>
                        <a
                          href={link.href}
                          target="_blank"
                          rel="noopener noreferrer"
                          className={`inline-flex items-center gap-1 transition-colors ${
                            isDark
                              ? "text-[#ffe6ef]/70 hover:text-white"
                              : "text-[#220914]/65 hover:text-[#c8225a]"
                          }`}
                        >
                          <span>{link.label}</span>
                          <ArrowUpRight className="h-3.5 w-3.5 opacity-55" />
                        </a>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="md:col-span-2">
                  <h3
                    className={`text-[12px] font-semibold uppercase tracking-[0.14em] ${
                      isDark ? "text-[#fff8fb]" : "text-[#220914]"
                    }`}
                  >
                    Legal
                  </h3>
                  <ul className="mt-4 space-y-2.5 text-[13.5px]">
                    {(
                      [
                        { id: "dmca", label: "DMCA" },
                        { id: "privacy", label: "Privacy" },
                        { id: "terms", label: "Terms" },
                        { id: "support", label: "Support" },
                      ] as const
                    ).map((item) => (
                      <li key={item.id}>
                        <button
                          type="button"
                          onClick={() => setOpenTab(item.id)}
                          className={`transition-colors ${
                            isDark
                              ? "text-[#ffe6ef]/70 hover:text-white"
                              : "text-[#220914]/65 hover:text-[#c8225a]"
                          }`}
                        >
                          {item.label}
                        </button>
                      </li>
                    ))}
                  </ul>
                </div>
              </>
            ) : (
              <div className="md:col-span-6 md:flex md:justify-end">
                <div>
                  <h3
                    className={`text-[12px] font-semibold uppercase tracking-[0.14em] ${
                      isDark ? "text-[#fff8fb]" : "text-[#1b0a12]"
                    }`}
                  >
                    Legal &amp; Support
                  </h3>
                  <ul className="mt-4 flex flex-wrap gap-x-7 gap-y-2.5 text-[13.5px]">
                    {(
                      [
                        { id: "dmca", label: "DMCA" },
                        { id: "privacy", label: "Privacy" },
                        { id: "terms", label: "Terms" },
                        { id: "support", label: "Support" },
                      ] as const
                    ).map((item) => (
                      <li key={item.id}>
                        <button
                          type="button"
                          onClick={() => setOpenTab(item.id)}
                          className={`transition-colors ${
                            isDark
                              ? "text-[#ffe6ef]/70 hover:text-white"
                              : "text-[#1b0a12]/65 hover:text-[#ff4d7c]"
                          }`}
                        >
                          {item.label}
                        </button>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            )}
          </div>

          {/* Minimal single-line copyright bar */}
          <div
            className={`mt-12 flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-t pt-6 text-[12px] ${
              isDark
                ? "border-white/15 text-[#ffe6ef]/55"
                : "border-[#220914]/10 text-[#220914]/55"
            }`}
          >
            <p>
              © {new Date().getFullYear()} PookieM. Does not host or store any
              media files on its servers.
            </p>
            <button
              type="button"
              onClick={scrollToTop}
              className={`group inline-flex w-fit items-center gap-1 font-medium transition-colors ${
                isDark
                  ? "text-[#ffe6ef]/75 hover:text-white"
                  : "text-[#220914]/65 hover:text-[#c8225a]"
              }`}
            >
              <span>Back to top</span>
              <ArrowUp className="h-3.5 w-3.5 transition-transform group-hover:-translate-y-0.5" />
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
