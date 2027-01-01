"use client";

import React from "react";
import Link from "next/link";
import { ArrowUp, ArrowUpRight } from "lucide-react";
import { useTheme } from "../context/ThemeContext";

interface PookieMHeaderProps {
  bowAnchorRef?: React.RefObject<HTMLSpanElement>;
}

export function PookieMHeader({ bowAnchorRef }: PookieMHeaderProps) {
  return (
    <div className="max-w-7xl mx-auto w-full flex items-center justify-center mb-2.5 sm:mb-5">
      <div
        aria-label="PookieM"
        className="font-display text-[36px] sm:text-5xl tracking-wide text-[#fff9fc] leading-none select-none"
      >
        {"PookieM".split("").map((ch, idx) =>
          ch === "P" ? (
            <span
              key={idx}
              className="pookiem-letter relative inline-block drop-shadow-[0_2.5px_0_rgba(27,10,18,0.4)]"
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
              className="pookiem-letter relative inline-block pkm-logo-m"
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
              className="pookiem-letter drop-shadow-[0_2.5px_0_rgba(27,10,18,0.4)]"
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

const FOOTER_LINKS = [
  { href: "/dmca", label: "DMCA" },
  { href: "/support", label: "Support" },
  { href: "/privacy", label: "Privacy" },
  { href: "/terms", label: "Terms" },
] as const;

export function PookieMFooter({
  bowAnchorRef,
  tone,
  holiday = false,
  githubUrl,
}: PookieMFooterProps) {
  const { mode } = useTheme();
  const isDark = (tone ?? mode) === "dark";

  const scrollUp = () => {
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  return (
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
          className="relative inline-block pkm-logo-m"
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

      {/* Clean single-row links to dedicated info pages */}
      <nav
        aria-label="Footer links"
        className={`mt-6 flex flex-wrap items-center justify-center gap-x-3 gap-y-2 text-[12.5px] font-medium ${
          isDark ? "text-[#ffe6ef]/80" : "text-[#220914]/70"
        }`}
      >
        {FOOTER_LINKS.map((item, idx) => (
          <React.Fragment key={item.href}>
            {idx > 0 && (
              <span aria-hidden="true" className="opacity-35">
                ·
              </span>
            )}
            <Link
              href={item.href}
              className={`transition-colors ${
                isDark ? "hover:text-white" : "hover:text-[#c8225a]"
              }`}
            >
              {item.label}
            </Link>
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
  );
}
