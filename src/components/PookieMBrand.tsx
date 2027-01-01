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
  githubUrl?: string;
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
  githubUrl,
}: PookieMFooterProps) {
  const [openTab, setOpenTab] = useState<FooterInfoTab | null>(null);
  const activeInfo = openTab ? FOOTER_INFO[openTab] : null;
  const isDark = tone === "dark";

  const scrollUp = () => {
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  return (
    <>
      <footer className="mx-auto w-full max-w-3xl px-5 pt-14 pb-10 flex flex-col items-center text-center select-none">
        {/* Iconic centered PookieM wordmark (refined clean scale) */}
        <div
          aria-label="PookieM"
          className={`font-display text-5xl sm:text-7xl tracking-wide leading-none ${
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
          className={`mt-3 text-[13px] ${
            isDark ? "text-[#ffe6ef]/70" : "text-[#220914]/60"
          }`}
        >
          Watch together, download offline, zero ads.
        </p>

        {/* Clean single-row text links (no bulky pills or boxes) */}
        <nav
          aria-label="Footer links"
          className={`mt-6 flex flex-wrap items-center justify-center gap-x-3 gap-y-2 text-[12.5px] font-medium ${
            isDark ? "text-[#ffe6ef]/80" : "text-[#220914]/70"
          }`}
        >
          {(
            [
              { id: "dmca", label: "DMCA" },
              { id: "support", label: "Support" },
              { id: "privacy", label: "Privacy" },
              { id: "terms", label: "Terms" },
            ] as const
          ).map((item, idx) => (
            <React.Fragment key={item.id}>
              {idx > 0 && (
                <span aria-hidden="true" className="opacity-35">
                  ·
                </span>
              )}
              <button
                type="button"
                onClick={() => setOpenTab(item.id)}
                className={`transition-colors ${
                  isDark ? "hover:text-white" : "hover:text-[#c8225a]"
                }`}
              >
                {item.label}
              </button>
            </React.Fragment>
          ))}
          {githubUrl && (
            <>
              <span aria-hidden="true" className="opacity-35">
                ·
              </span>
              <a
                href={githubUrl}
                target="_blank"
                rel="noopener noreferrer"
                className={`inline-flex items-center gap-0.5 transition-colors ${
                  isDark ? "hover:text-white" : "hover:text-[#c8225a]"
                }`}
              >
                <span>GitHub</span>
                <ArrowUpRight className="h-3 w-3 opacity-65" />
              </a>
            </>
          )}
        </nav>

        <div
          aria-hidden="true"
          className={`mt-6 h-px w-20 ${
            isDark ? "bg-white/20" : "bg-[#220914]/15"
          }`}
        />

        <div
          className={`mt-4 flex flex-wrap items-center justify-center gap-x-3 gap-y-1 text-[11px] ${
            isDark ? "text-[#ffe6ef]/55" : "text-[#220914]/50"
          }`}
        >
          <span>© {new Date().getFullYear()} PookieM</span>
          <span aria-hidden="true" className="opacity-50">
            ·
          </span>
          <span>No media files hosted on our servers</span>
          {githubUrl && (
            <>
              <span aria-hidden="true" className="opacity-50">
                ·
              </span>
              <button
                type="button"
                onClick={scrollUp}
                className={`inline-flex items-center gap-0.5 font-medium transition-colors ${
                  isDark ? "hover:text-white" : "hover:text-[#c8225a]"
                }`}
              >
                <span>Top</span>
                <ArrowUp className="h-3 w-3" />
              </button>
            </>
          )}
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
                ? "bg-[#1c0a13] border-white/15 text-[#fff7fa] shadow-2xl"
                : "grab-card"
            }`}
          >
            <div
              className={`flex items-center justify-between gap-3 pb-3 border-b ${
                isDark ? "border-white/10" : "border-[#1b0a12]/10"
              }`}
            >
              <h3
                className={`text-lg font-bold ${
                  isDark ? "text-[#fff7fa]" : "text-[#1b0a12]"
                }`}
              >
                {activeInfo.title}
              </h3>
              <button
                type="button"
                onClick={() => setOpenTab(null)}
                className={`p-1.5 rounded-full border transition-colors ${
                  isDark
                    ? "bg-[#28111c] border-white/15 text-[#f7dce6] hover:bg-[#ff4d7c] hover:text-white"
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
                      ? "bg-[#28111c] border-white/15 text-[#f7dce6]/80 hover:bg-[#331624]"
                      : "bg-[#fcebf1] border-[#1b0a12] text-[#1b0a12] hover:bg-[#fffafc]"
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            <ul
              className={`space-y-2.5 text-xs leading-relaxed ${
                isDark ? "text-[#f7dce6]/80" : "text-[#1b0a12]/80"
              }`}
            >
              {activeInfo.points.map((pt, i) => (
                <li
                  key={i}
                  className={`p-3 rounded-2xl border ${
                    isDark
                      ? "bg-[#26101b] border-white/10"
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
