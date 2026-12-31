"use client";

import React from "react";
import { Pencil, Play } from "lucide-react";
import { UserAvatarBadge } from "./OnboardingModal";
import { PookieBowSvg, PorikiBatSvg } from "./TravelingBow";

/**
 * Interactive 2D Butterfly Diorama Stage (Female companion)
 */
export function AnimatedButterfly2D({
  active = false,
  justSelected = false,
}: {
  active?: boolean;
  justSelected?: boolean;
}) {
  return (
    <div className="relative w-full h-32 rounded-[22px] overflow-hidden flex items-center justify-center select-none bg-gradient-to-br from-[#ffe5ef] via-[#fff5f9] to-[#ffd2e3]">
      {/* Soft radial dawn bloom */}
      <div
        aria-hidden="true"
        className={`absolute w-36 h-36 rounded-full bg-[#ff4d7c]/22 blur-2xl transition-all duration-500 ${
          active ? "scale-125 opacity-100 onb-pulse-slow" : "scale-90 opacity-45"
        }`}
      />

      {/* 2D Ambient twinkling stars & floating petals */}
      <svg
        viewBox="0 0 220 120"
        className="absolute inset-0 w-full h-full pointer-events-none"
        aria-hidden="true"
      >
        <circle
          cx="38"
          cy="34"
          r="4"
          fill="#ff4d7c"
          opacity={active ? 0.55 : 0.2}
          className="onb-float-slow"
        />
        <circle
          cx="184"
          cy="86"
          r="3.2"
          fill="#ff7aa2"
          opacity={active ? 0.7 : 0.25}
          className="onb-float-rev"
        />
        <path
          d="M174 26 L176 31 L181 33 L176 35 L174 40 L172 35 L167 33 L172 31 Z"
          fill="#ff4d7c"
          opacity={active ? 0.9 : 0.3}
          className="onb-twinkle-1"
        />
        <path
          d="M48 84 L49.5 88 L53.5 89.5 L49.5 91 L48 95 L46.5 91 L42.5 89.5 L46.5 88 Z"
          fill="#1b0a12"
          opacity={active ? 0.45 : 0.15}
          className="onb-twinkle-2"
        />
      </svg>

      {/* Authentic PookieM Butterfly SVG */}
      <div
        className={`relative z-10 transition-transform duration-500 ${
          justSelected
            ? "is-wafting onb-mascot-hover scale-110"
            : active
            ? "is-flying onb-mascot-hover scale-105"
            : "is-perched opacity-80 scale-95"
        }`}
      >
        <PookieBowSvg mood={active ? "cuddle" : "normal"} sizeClass="w-20 h-16" />
      </div>
    </div>
  );
}

/**
 * Interactive 2D Night-Sky Bat Diorama Stage (Male companion)
 */
export function AnimatedBat2D({
  active = false,
  justSelected = false,
}: {
  active?: boolean;
  justSelected?: boolean;
}) {
  return (
    <div className="relative w-full h-32 rounded-[22px] overflow-hidden flex items-center justify-center select-none bg-gradient-to-br from-[#1b0a12] via-[#2b101d] to-[#3a1628]">
      {/* Soft rose moonlight glow */}
      <div
        aria-hidden="true"
        className={`absolute w-36 h-36 rounded-full bg-[#ff4d7c]/20 blur-2xl transition-all duration-500 ${
          active ? "scale-125 opacity-100 onb-pulse-slow" : "scale-90 opacity-45"
        }`}
      />

      {/* 2D Crescent Moon & Twinkling Night Stars */}
      <svg
        viewBox="0 0 220 120"
        className="absolute inset-0 w-full h-full pointer-events-none"
        aria-hidden="true"
      >
        <g className="onb-float-slow">
          <path
            d="M174 22 A14 14 0 1 0 190 42 A11 11 0 1 1 174 22 Z"
            fill="#ffd166"
            opacity={active ? 0.92 : 0.45}
          />
        </g>
        <circle
          cx="42"
          cy="32"
          r="2"
          fill="#fffafc"
          opacity={active ? 0.85 : 0.3}
          className="onb-twinkle-1"
        />
        <circle
          cx="58"
          cy="88"
          r="1.8"
          fill="#ff85a8"
          opacity={active ? 0.8 : 0.3}
          className="onb-twinkle-2"
        />
        <path
          d="M150 86 L151.5 90 L155.5 91.5 L151.5 93 L150 97 L148.5 93 L144.5 91.5 L148.5 90 Z"
          fill="#fffafc"
          opacity={active ? 0.75 : 0.25}
          className="onb-twinkle-1"
        />
      </svg>

      {/* Authentic PookieM Bat SVG */}
      <div
        className={`relative z-10 transition-transform duration-500 ${
          justSelected
            ? "is-wafting onb-mascot-hover scale-110"
            : active
            ? "is-flying onb-mascot-hover scale-105"
            : "is-perched opacity-80 scale-95"
        }`}
      >
        <PorikiBatSvg mood={active ? "cuddle" : "normal"} sizeClass="w-20 h-16" />
      </div>
    </div>
  );
}

/**
 * Scene 1: Interactive Orbiting Avatar Stage with reactive aura & live perched companion
 */
export function IdentityStage2D({
  name,
  bio,
  avatarUrl,
  avatarBg,
  avatarIcon,
  role,
  isTyping,
  onUploadClick,
}: {
  name: string;
  bio: string;
  avatarUrl?: string | null;
  avatarBg?: string;
  avatarIcon?: string;
  role: "pookie" | "poriki";
  isTyping?: boolean;
  onUploadClick: () => void;
}) {
  const displayName = name.trim() || "Your Name";
  const displayBio = bio.trim();
  const auraColor = avatarUrl ? "#ff4d7c" : avatarBg || "#ff4d7c";

  return (
    <div className="relative flex flex-col items-center justify-center py-2 select-none">
      {/* Live tinted halo + orbiting ring + large interactive avatar */}
      <div className="relative flex items-center justify-center mb-3.5">
        <div
          aria-hidden="true"
          className="absolute w-32 h-32 rounded-full blur-2xl opacity-30 transition-colors duration-500 onb-pulse-slow"
          style={{ backgroundColor: auraColor }}
        />

        {/* Rotating subtle dashed ring */}
        <svg
          viewBox="0 0 112 112"
          className="absolute w-28 h-28 pointer-events-none onb-orbit-ring"
          aria-hidden="true"
        >
          <circle
            cx="56"
            cy="56"
            r="52"
            fill="none"
            stroke="#1b0a12"
            strokeOpacity="0.18"
            strokeWidth="1.5"
            strokeDasharray="6 6"
          />
          <circle cx="56" cy="4" r="3" fill="#ff4d7c" />
        </svg>

        {/* Avatar Circle + Pencil Button */}
        <div className="relative z-10">
          <div className="scale-110 transition-transform duration-300">
            <UserAvatarBadge
              name={displayName}
              avatarUrl={avatarUrl}
              avatarBg={avatarBg}
              avatarIcon={avatarIcon}
              size="lg"
            />
          </div>

          <button
            type="button"
            onClick={onUploadClick}
            title="Upload profile photo"
            className="absolute -bottom-1.5 -right-1.5 w-8 h-8 rounded-full bg-[#1b0a12] text-[#fffafc] ring-2 ring-[#fffafc] flex items-center justify-center shadow-lg hover:bg-[#ff4d7c] hover:scale-105 transition-all cursor-pointer"
          >
            <Pencil className="w-3.5 h-3.5" />
          </button>

          {/* Companion perched or flying live as you type */}
          <div
            className={`absolute -top-4 -right-5 pointer-events-none transition-all duration-300 ${
              isTyping ? "is-flying -translate-y-1 scale-105" : "is-perched"
            }`}
          >
            {role === "poriki" ? (
              <PorikiBatSvg mood="cuddle" sizeClass="w-10 h-8" />
            ) : (
              <PookieBowSvg mood="cuddle" sizeClass="w-10 h-8" />
            )}
          </div>
        </div>
      </div>

      {/* Tactile Ink-Capsule Live Name Plate */}
      <div className="ink-capsule rounded-full px-4 py-1.5 flex items-center gap-2 max-w-[280px]">
        <span className="w-2 h-2 rounded-full bg-[#ff4d7c] shrink-0 onb-heartbeat" />
        <span className="text-xs sm:text-sm font-bold text-[#fffafc] truncate">
          {displayName}
        </span>
      </div>

      {displayBio && (
        <p className="text-xs text-[#5d3d4b] font-medium mt-1.5 max-w-[260px] truncate text-center">
          {displayBio}
        </p>
      )}
    </div>
  );
}

/**
 * Scene 3: 2D Cinema Projector beaming your selected genres in real time
 */
export function CinemaMoodStage2D({
  selectedGenres,
}: {
  selectedGenres: string[];
}) {
  const count = selectedGenres.length;
  const spotlightGenres = selectedGenres.slice(0, 3);

  return (
    <div className="relative w-full h-28 rounded-[22px] bg-[#1b0a12] overflow-hidden flex items-center px-4 sm:px-5 shadow-[0_14px_32px_rgba(27,10,18,0.2)] select-none">
      {/* Projector Light Beam */}
      <div
        aria-hidden="true"
        className="absolute inset-y-0 left-20 right-0 pointer-events-none"
        style={{
          background:
            "linear-gradient(90deg, rgba(255,77,124,0.34) 0%, rgba(255,77,124,0.12) 55%, rgba(255,77,124,0) 100%)",
          clipPath: "polygon(0% 38%, 100% 0%, 100% 100%, 0% 62%)",
        }}
      />

      {/* Left Dual Spinning 2D Reels */}
      <svg
        viewBox="0 0 96 90"
        className="w-20 h-20 shrink-0 relative z-10 overflow-visible"
        aria-hidden="true"
      >
        <g transform="translate(26, 26)">
          <g className={count > 0 ? "onb-reel-spin-fast" : "onb-reel-spin"}>
            <circle cx="0" cy="0" r="19" fill="#2c111d" stroke="#fffafc" strokeOpacity="0.2" strokeWidth="1.5" />
            <circle cx="0" cy="-9" r="3.5" fill="#ff4d7c" />
            <circle cx="8.5" cy="4" r="3.5" fill="#fffafc" opacity="0.85" />
            <circle cx="-8.5" cy="4" r="3.5" fill="#fffafc" opacity="0.85" />
          </g>
        </g>
        <g transform="translate(60, 30)">
          <g className={count > 0 ? "onb-reel-spin-fast" : "onb-reel-spin"}>
            <circle cx="0" cy="0" r="22" fill="#3a1627" stroke="#ff4d7c" strokeOpacity="0.45" strokeWidth="1.5" />
            <circle cx="0" cy="-11" r="4" fill="#fffafc" />
            <circle cx="10" cy="5" r="4" fill="#ff4d7c" />
            <circle cx="-10" cy="5" r="4" fill="#fffafc" />
            <circle cx="0" cy="0" r="4.5" fill="#ff4d7c" />
          </g>
        </g>
        <rect x="18" y="48" width="54" height="24" rx="7" fill="#fffafc" fillOpacity="0.12" />
        <path d="M72 54 L84 49 V71 L72 66 Z" fill="#ff4d7c" />
        <circle cx="32" cy="60" r="4" fill="#ff4d7c" />
      </svg>

      {/* Projected Genre Tags floating inside Beam */}
      <div className="relative z-10 flex-1 pl-3 flex flex-col justify-center gap-1.5 min-w-0">
        {spotlightGenres.length > 0 ? (
          <div className="flex flex-wrap gap-1.5">
            {spotlightGenres.map((genre, i) => (
              <span
                key={genre}
                className="onb-chip-in px-2.5 py-1 rounded-full bg-[#fffafc]/95 text-[#1b0a12] text-[11px] font-extrabold shadow-sm"
                style={{ animationDelay: `${i * 40}ms` }}
              >
                {genre}
              </span>
            ))}
            {count > 3 && (
              <span className="px-2.5 py-1 rounded-full bg-[#ff4d7c] text-[#fffafc] text-[11px] font-extrabold">
                +{count - 3} more
              </span>
            )}
          </div>
        ) : (
          <span className="text-xs font-semibold text-[#fffafc]/65">
            Tap your favorite genres below
          </span>
        )}
        <span className="text-[11px] text-[#f7dce6]/65 font-medium">
          {count} {count === 1 ? "genre" : "genres"} queued
        </span>
      </div>
    </div>
  );
}

/**
 * Scene 4: Interactive 2D Mini Theater Lounge with curtains, resolution bar, & Up Next card
 */
export function TheaterPreviewStage2D({
  quality,
  autoplayNext,
  role,
}: {
  quality: "auto" | "1080p" | "720p";
  autoplayNext: boolean;
  role: "pookie" | "poriki";
}) {
  return (
    <div className="relative w-full h-36 rounded-[24px] bg-gradient-to-b from-[#17080f] to-[#28101c] overflow-hidden p-4 flex flex-col justify-between shadow-[0_18px_40px_rgba(27,10,18,0.24)] select-none">
      {/* Animated Ambient Rose Curtains on left/right edges */}
      <div
        aria-hidden="true"
        className="absolute inset-y-0 left-0 w-7 bg-gradient-to-r from-[#ff4d7c]/35 to-transparent onb-curtain-l pointer-events-none"
      />
      <div
        aria-hidden="true"
        className="absolute inset-y-0 right-0 w-7 bg-gradient-to-l from-[#ff4d7c]/35 to-transparent onb-curtain-r pointer-events-none"
      />

      {/* Ambient screen glow */}
      <div
        aria-hidden="true"
        className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-48 h-24 rounded-full bg-[#ff4d7c]/22 blur-2xl onb-pulse-slow pointer-events-none"
      />

      {/* Top HUD */}
      <div className="relative z-10 flex items-center justify-between gap-2">
        <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-[#fffafc]/85">
          <span className="w-2 h-2 rounded-full bg-[#ff4d7c] animate-pulse" />
          PookieM Theater
        </span>
        <span className="px-2.5 py-0.5 rounded-full bg-[#ff4d7c] text-[#fffafc] text-[11px] font-bold">
          {quality === "auto" ? "Auto HD" : quality}
        </span>
      </div>

      {/* Center Player Wave + Live Autoplay Next Preview */}
      <div className="relative z-10 flex items-center justify-between gap-3 my-auto">
        <div className="flex items-center gap-3 flex-1 min-w-0">
          <div className="w-10 h-10 rounded-full bg-[#fffafc]/14 ring-1 ring-[#fffafc]/20 flex items-center justify-center shrink-0">
            <Play className="w-4 h-4 fill-[#fffafc] text-[#fffafc] ml-0.5" />
          </div>
          <div className="flex-1 space-y-1.5 min-w-0">
            <div
              className="h-2 rounded-full bg-gradient-to-r from-[#ff4d7c] to-[#ff85a8] transition-all duration-300"
              style={{
                width:
                  quality === "1080p" ? "96%" : quality === "auto" ? "80%" : "60%",
              }}
            />
            <div className="text-[11px] text-[#fffafc]/60 font-medium">
              {quality === "1080p"
                ? "Crisp Full HD locked"
                : quality === "auto"
                ? "Adaptive speed tuning"
                : "Fast data-saver playback"}
            </div>
          </div>
        </div>

        {/* Live Up-Next Slide Pill when Autoplay Next is ON */}
        <div
          className={`transition-all duration-300 rounded-xl px-2.5 py-1.5 text-[10px] font-bold shrink-0 ${
            autoplayNext
              ? "bg-[#fffafc]/15 text-[#fffafc] translate-x-0 opacity-100"
              : "bg-[#fffafc]/5 text-[#fffafc]/35 translate-x-2 opacity-60"
          }`}
        >
          {autoplayNext ? "Up Next: Auto" : "Auto-next off"}
        </div>
      </div>

      {/* Bottom Progress Bar + Mascot watching */}
      <div className="relative z-10 flex items-center gap-3">
        <div className="flex-1 h-1.5 rounded-full bg-[#fffafc]/15 overflow-hidden">
          <div className="h-full rounded-full bg-[#ff4d7c] onb-progress-sweep" />
        </div>
        <div className="is-perched shrink-0">
          {role === "poriki" ? (
            <PorikiBatSvg mood="cuddle" sizeClass="w-7 h-5" />
          ) : (
            <PookieBowSvg mood="cuddle" sizeClass="w-7 h-5" />
          )}
        </div>
      </div>
    </div>
  );
}
