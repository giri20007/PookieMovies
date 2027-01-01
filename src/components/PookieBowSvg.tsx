"use client";

import React, { useId } from "react";

export type PookieBowMood =
  | "normal"
  | "fight"
  | "impress"
  | "cuddle"
  | "shy";

/**
 * Shared 3D hinged-wing PookieM Rose butterfly used identically across both
 * the main app (TravelingBow, Onboarding) and the /get-app landing page (StoryBow).
 * Wired to parent .is-flying, .is-perched, .is-wafting, and .is-shy state classes.
 */
export function PookieBowSvg({
  mood = "normal",
  sizeClass = "w-9 h-7",
}: {
  mood?: PookieBowMood;
  sizeClass?: string;
}) {
  const reactId = useId();
  const gradId = `pkmAppBf_${reactId.replace(/[^a-zA-Z0-9_-]/g, "")}`;
  const isFight = mood === "fight";
  const isSweet = mood === "cuddle" || mood === "impress" || mood === "shy";
  const moodKey = isFight ? "fight" : isSweet ? "sweet" : "normal";

  const wingSvg = (
    <svg
      viewBox="0 0 50 100"
      width="100%"
      height="100%"
      className="overflow-visible block"
      aria-hidden="true"
    >
      <g
        fill={`url(#${gradId})`}
        stroke="#1b0a12"
        strokeWidth="2.8"
        strokeLinejoin="round"
      >
        <path d="M1 48C6 20 26 4 47 8C53 24 40 47 1 52Z" />
        <path d="M1 51C28 46 48 62 40 78C34 97 9 90 1 58Z" />
      </g>
      <path
        d="M2 49L38 16M2 49L42 31M2 54L34 76M2 54L18 82"
        stroke="#1b0a12"
        strokeWidth="1.05"
        strokeOpacity="0.65"
        fill="none"
      />
      <g fill="#fffafc">
        <circle cx="42" cy="14" r="2.2" />
        <circle cx="44" cy="22" r="1.5" />
        <circle cx="35" cy="83" r="2" />
      </g>
    </svg>
  );

  return (
    <span
      className={`relative inline-flex items-center justify-center shrink-0 overflow-visible ${sizeClass}`}
    >
      <svg
        width="0"
        height="0"
        className="absolute pointer-events-none"
        aria-hidden="true"
      >
        <defs>
          <radialGradient id={gradId} cx="0%" cy="50%" r="105%">
            <stop offset="0%" stopColor={isFight ? "#2b0918" : "#3c0e24"} />
            <stop offset="46%" stopColor={isFight ? "#ff3568" : "#ff4d7c"} />
            <stop offset="100%" stopColor="#ffe4ef" />
          </radialGradient>
        </defs>
      </svg>

      <span
        className="pkm-app-bf h-full aspect-square scale-[1.16]"
        data-mood={moodKey}
        aria-hidden="true"
      >
        <span className="pkm-app-bf-l">{wingSvg}</span>
        <span className="pkm-app-bf-r">{wingSvg}</span>
        <span className="pkm-app-bf-body">
          <svg
            viewBox="0 0 100 100"
            width="100%"
            height="100%"
            className="block overflow-visible"
            aria-hidden="true"
          >
            <ellipse cx="50" cy="54" rx="3.2" ry="23" fill="#1b0a12" />
            <circle cx="50" cy="30" r="4.2" fill="#1b0a12" />
            <path
              d="M49 28Q44 14 36 11M51 28Q56 14 64 11"
              stroke="#f4c76b"
              strokeWidth="1.7"
              strokeLinecap="round"
              fill="none"
            />
            <circle cx="36" cy="11" r="1.5" fill="#f4c76b" />
            <circle cx="64" cy="11" r="1.5" fill="#f4c76b" />
            {isSweet && (
              <>
                <circle cx="44" cy="36" r="2.2" fill="#ff9ec0" fillOpacity="0.85" />
                <circle cx="56" cy="36" r="2.2" fill="#ff9ec0" fillOpacity="0.85" />
              </>
            )}
          </svg>
        </span>
      </span>
    </span>
  );
}
