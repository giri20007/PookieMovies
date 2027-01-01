"use client";

import React, { useEffect } from "react";
import Link from "next/link";
import { ArrowLeft, ArrowUpRight } from "lucide-react";
import { PookieMFooter } from "./PookieMBrand";
import { ThemeToggle, useTheme } from "../context/ThemeContext";

export interface InfoSection {
  title: string;
  body: string;
  bullets?: string[];
}

interface InfoPageShellProps {
  eyebrow: string;
  title: string;
  summary: string;
  updatedLabel: string;
  activePath: "/dmca" | "/support" | "/privacy" | "/terms";
  sections: InfoSection[];
  cta?: { label: string; href: string; external?: boolean };
}

const INFO_NAV = [
  { href: "/dmca", label: "DMCA" },
  { href: "/support", label: "Support" },
  { href: "/privacy", label: "Privacy" },
  { href: "/terms", label: "Terms" },
] as const;

export function InfoPageShell({
  eyebrow,
  title,
  summary,
  updatedLabel,
  activePath,
  sections,
  cta,
}: InfoPageShellProps) {
  const { mode } = useTheme();

  useEffect(() => {
    document.documentElement.classList.add("winter-night");
    document.body.classList.add("winter-night");
    return () => {
      document.documentElement.classList.remove("winter-night");
      document.body.classList.remove("winter-night");
    };
  }, []);

  return (
    <div
      data-winter-mode={mode}
      className="pkm-winter-sky min-h-screen w-full overflow-x-clip flex flex-col"
      style={{ color: "var(--wt-hero-text)" }}
    >
      {/* Minimal editorial header with back link & matching Light/Dark toggle */}
      <header className="mx-auto flex w-full max-w-4xl items-center justify-between gap-4 px-5 pt-6 sm:pt-8">
        <Link
          href="/get-app"
          className="inline-flex items-center gap-2 rounded-full border px-3.5 py-1.5 text-[12.5px] font-medium transition hover:-translate-x-0.5"
          style={{
            backgroundColor: "var(--wt-hero-pill-bg)",
            borderColor: "var(--wt-hero-pill-border)",
            color: "var(--wt-hero-pill-text)",
          }}
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          <span>Back to PookieMovies</span>
        </Link>

        <ThemeToggle variant="inline" />
      </header>

      {/* Main editorial document body */}
      <main className="mx-auto w-full max-w-4xl flex-1 px-5 pt-12 sm:pt-16 pb-8">
        <div className="max-w-2xl">
          <p
            className="font-mono text-[11px] uppercase tracking-[0.2em]"
            style={{ color: "var(--wt-hero-muted)" }}
          >
            {eyebrow} · {updatedLabel}
          </p>
          <h1
            className="mt-3 font-display text-[clamp(2.6rem,7vw,4.4rem)] uppercase leading-[0.95]"
            style={{ color: "var(--wt-hero-text)" }}
          >
            {title}
          </h1>
          <p
            className="mt-4 text-[15.5px] sm:text-[17px] leading-[1.68]"
            style={{ color: "var(--wt-hero-muted)" }}
          >
            {summary}
          </p>
        </div>

        {/* Clean underline page switcher */}
        <nav
          aria-label="Legal and support pages"
          className="mt-9 flex flex-wrap gap-2 border-b pb-4"
          style={{ borderColor: "var(--wt-spec-line)" }}
        >
          {INFO_NAV.map((item) => {
            const active = item.href === activePath;
            return (
              <Link
                key={item.href}
                href={item.href}
                className="rounded-full border px-4 py-1.5 text-[12.5px] font-semibold transition"
                style={
                  active
                    ? {
                        backgroundColor: "var(--wt-btn-bg)",
                        borderColor: "var(--wt-btn-border)",
                        color: "#ffffff",
                      }
                    : {
                        backgroundColor: "var(--wt-sec-bg)",
                        borderColor: "var(--wt-sec-border)",
                        color: "var(--wt-sec-text)",
                      }
                }
              >
                {item.label}
              </Link>
            );
          })}
        </nav>

        {/* Clean numbered editorial reading card */}
        <article
          className="mt-8 rounded-[28px] border p-6 sm:p-10 shadow-[0_24px_60px_-28px_rgba(27,10,18,0.42)]"
          style={{
            backgroundColor: "var(--wt-card-bg)",
            borderColor: "var(--wt-card-border)",
            color: "var(--wt-card-text)",
          }}
        >
          <div className="divide-y" style={{ borderColor: "var(--wt-card-divider)" }}>
            {sections.map((sec, idx) => (
              <section
                key={sec.title}
                className="py-7 first:pt-0 last:pb-0"
                style={{ borderColor: "var(--wt-card-divider)" }}
              >
                <div className="flex items-baseline gap-3">
                  <span
                    className="font-mono text-[11px] font-bold"
                    style={{ color: "var(--wt-lower-accent)" }}
                  >
                    {String(idx + 1).padStart(2, "0")}
                  </span>
                  <h2
                    className="text-lg sm:text-xl font-bold tracking-tight"
                    style={{ color: "var(--wt-card-text)" }}
                  >
                    {sec.title}
                  </h2>
                </div>
                <p
                  className="mt-3 pl-7 text-[14.5px] sm:text-[15px] leading-[1.75]"
                  style={{ color: "var(--wt-card-muted)" }}
                >
                  {sec.body}
                </p>
                {sec.bullets && sec.bullets.length > 0 && (
                  <ul
                    className="mt-3.5 pl-7 space-y-2 text-[14px] sm:text-[14.5px] leading-[1.65]"
                    style={{ color: "var(--wt-card-muted)" }}
                  >
                    {sec.bullets.map((b) => (
                      <li key={b} className="flex items-start gap-2.5">
                        <span
                          aria-hidden="true"
                          className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-[#ff4d7c]"
                        />
                        <span>{b}</span>
                      </li>
                    ))}
                  </ul>
                )}
              </section>
            ))}
          </div>

          {cta && (
            <div
              className="mt-8 border-t pt-6 flex flex-wrap items-center justify-between gap-4"
              style={{ borderColor: "var(--wt-card-divider)" }}
            >
              <span
                className="text-[13.5px]"
                style={{ color: "var(--wt-card-muted)" }}
              >
                Need something else? Check the public repository for releases and issues.
              </span>
              {cta.external ? (
                <a
                  href={cta.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-full bg-[#ff4d7c] px-5 py-2.5 text-[13.5px] font-semibold text-white transition hover:bg-[#f23d6f]"
                >
                  <span>{cta.label}</span>
                  <ArrowUpRight className="h-4 w-4" />
                </a>
              ) : (
                <Link
                  href={cta.href}
                  className="inline-flex items-center gap-1.5 rounded-full bg-[#ff4d7c] px-5 py-2.5 text-[13.5px] font-semibold text-white transition hover:bg-[#f23d6f]"
                >
                  <span>{cta.label}</span>
                </Link>
              )}
            </div>
          )}
        </article>
      </main>

      <div className="px-5 pb-10">
        <PookieMFooter
          tone={mode}
          githubUrl="https://github.com/giri20007/PookieMovies"
        />
      </div>
    </div>
  );
}
