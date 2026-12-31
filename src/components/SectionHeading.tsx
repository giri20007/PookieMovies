"use client";

import React, { useEffect, useRef, useState } from "react";
import { ChevronRight } from "lucide-react";

interface SectionHeadingProps {
  title: string;
  isNumberedRow?: boolean;
  onClick?: () => void;
  showArrow?: boolean;
  hideLine?: boolean;
}

/**
 * Renders grabdot.app-style condensed Black + Light White center-cracked section titles
 * with per-character elastic spawning animations on scroll reveal.
 */
export function SectionHeading({
  title,
  isNumberedRow = false,
  onClick,
  showArrow = true,
  hideLine = false,
}: SectionHeadingProps) {
  const ref = useRef<HTMLDivElement>(null);
  const [revealed, setRevealed] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          setRevealed(true);
          observer.disconnect();
        }
      },
      { threshold: 0.15, rootMargin: "0px 0px 40px 0px" }
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const isTop10 = isNumberedRow || title.toLowerCase().startsWith("top 10");
  const fullDisplayText =
    title.toLowerCase() === "top 10"
      ? "Top 10 Movies Today"
      : isTop10 && !title.toLowerCase().includes("top 10")
      ? `Top 10 ${title}`
      : title;
  const chars = Array.from(fullDisplayText);

  const content = (
    <div
      ref={ref}
      aria-label={fullDisplayText}
      className={`group/heading flex items-center gap-3 sm:gap-4 w-full select-none ${
        onClick ? "cursor-pointer" : "cursor-default"
      }`}
    >
      {/* Condensed Solid Black Display Letters with Spawning Animation */}
      <div
        className="flex flex-wrap items-baseline font-display text-[20px] sm:text-[23px] md:text-[26px] leading-[1.05] tracking-[0.015em] text-[#1b0a12] shrink-0 max-w-full"
        aria-hidden="true"
      >
        {chars.map((char, idx) => {
          if (char === " ") {
            return <span key={`sp-${idx}`} className="inline-block w-[0.26em]" />;
          }

          const tilt = idx % 2 === 0 ? "-5deg" : "4.5deg";
          const delayMs = Math.min(idx * 24, 480);

          return (
            <span
              key={`ch-${idx}`}
              className={`grab-crack-char inline-block text-[#1b0a12] ${
                revealed ? "is-revealed" : ""
              }`}
              style={
                {
                  "--crack-delay": `${delayMs}ms`,
                  "--crack-tilt": tilt,
                } as React.CSSProperties
              }
            >
              {char}
            </span>
          );
        })}
      </div>

      {/* Subtle hairline divider */}
      {!hideLine && (
        <div
          className={`relative flex-1 min-w-[20px] h-[1px] bg-[#1b0a12]/12 overflow-hidden origin-left transition-transform duration-700 ease-out ${
            revealed ? "scale-x-100" : "scale-x-0"
          }`}
          aria-hidden="true"
        >
          <span className="section-rule-sheen absolute inset-y-0 left-0 w-24" />
        </div>
      )}

      {/* Clean Right Action Cue */}
      {showArrow && (
        <span className="inline-flex items-center gap-0.5 text-xs font-semibold text-[#1b0a12]/50 group-hover/heading:text-[#ff4d7c] transition-colors duration-200 shrink-0">
          <span className="hidden sm:inline">See all</span>
          <ChevronRight className="w-4 h-4 transition-transform duration-300 group-hover/heading:translate-x-1" />
        </span>
      )}
    </div>
  );

  return (
    <h3 className={`m-0 leading-none ${hideLine ? "w-auto shrink-0" : "w-full"}`}>
      {onClick ? (
        <button type="button" onClick={onClick} className="w-full text-left block">
          {content}
        </button>
      ) : (
        content
      )}
    </h3>
  );
}
