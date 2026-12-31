"use client";

import React from "react";

interface MediaTypeCapsuleProps {
  value: "all" | "movie" | "series";
  onChange: (next: "all" | "movie" | "series") => void;
}

/**
 * Compact sliding ink-capsule switcher matching PookieM's top/bottom navigation bars.
 */
export function MediaTypeCapsule({ value, onChange }: MediaTypeCapsuleProps) {
  const tabs = [
    { id: "all", label: "All" },
    { id: "movie", label: "Movies" },
    { id: "series", label: "Series" },
  ] as const;

  const activeIndex = Math.max(
    0,
    tabs.findIndex((t) => t.id === value)
  );

  return (
    <div className="ink-capsule-compact relative p-[3px] rounded-full w-[166px] sm:w-[188px] shrink-0 select-none">
      {/* Subtle Top Rim Highlight */}
      <div className="absolute inset-x-4 top-0 h-[1px] bg-gradient-to-r from-transparent via-white/25 to-transparent pointer-events-none" />

      {/* Sliding Hot-Pink Active Pill */}
      <div
        className="ink-capsule-compact-pill absolute top-[3px] bottom-[3px] w-[calc((100%-6px)/3)] rounded-full pointer-events-none transition-transform duration-500 ease-[cubic-bezier(0.34,1.35,0.5,1)]"
        style={{
          transform: `translateX(${activeIndex * 100}%)`,
        }}
      />

      <div className="relative z-10 grid grid-cols-3 items-center">
        {tabs.map((tab) => {
          const isActive = value === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => onChange(tab.id)}
              className={`h-7 flex items-center justify-center rounded-full font-mono text-[10px] font-bold uppercase tracking-wide transition-all duration-200 active:scale-95 ${
                isActive
                  ? "text-[#fffafc]"
                  : "text-[#fffafc]/60 hover:text-[#fffafc]"
              }`}
            >
              {tab.label}
            </button>
          );
        })}
      </div>
    </div>
  );
}
