"use client";

import React from "react";

interface SantaCapProps {
  className?: string;
  /** Tilt angle in degrees; negative tilts naturally left off a letter corner */
  rotate?: number;
}

/**
 * Hand-crafted miniature Santa cap vector meant to perch on top-left corners of logos ("P" in PkM / PookieM).
 * Zero animations or filters for crisp 120fps rendering on all devices.
 */
export function SantaCap({ className = "h-5 w-6", rotate = -16 }: SantaCapProps) {
  return (
    <svg
      viewBox="0 0 48 38"
      aria-hidden="true"
      className={`pointer-events-none select-none ${className}`}
      style={{ transform: `rotate(${rotate}deg)` }}
    >
      {/* Curved red velvet cone drooping to the left */}
      <path
        d="M11 26 C12 10, 26 4, 38 11 C34 10, 28 11, 25 14 C31 14, 35 19, 36 26 Z"
        fill="#df2f52"
        stroke="#1b0a12"
        strokeWidth="2.4"
        strokeLinejoin="round"
      />
      {/* Deeper crimson fold shadow */}
      <path
        d="M17 24 C19 16, 26 13, 33 14 C34 18, 35 21, 35 24 Z"
        fill="#b31d3c"
        opacity="0.55"
      />
      {/* Soft top highlight */}
      <path
        d="M15 19 C17 12, 23 8, 30 9"
        fill="none"
        stroke="#ff7a96"
        strokeWidth="2"
        strokeLinecap="round"
        opacity="0.7"
      />
      {/* Fluffy curved tail behind pom-pom */}
      <path
        d="M36 10 C40 12, 41 16, 39 19"
        fill="none"
        stroke="#df2f52"
        strokeWidth="5"
        strokeLinecap="round"
      />
      {/* Fluffy pom-pom */}
      <circle
        cx="40"
        cy="21"
        r="5.2"
        fill="#fff8fa"
        stroke="#1b0a12"
        strokeWidth="2.2"
      />
      {/* Plush white fur brim */}
      <path
        d="M8 25 C8 22, 12 20, 17 21 C20 19, 27 19, 30 21 C35 20, 39 22, 39 25 C39 28.5, 36 31, 32 31 L14 31 C10.5 31, 8 28.5, 8 25 Z"
        fill="#fff8fa"
        stroke="#1b0a12"
        strokeWidth="2.4"
        strokeLinejoin="round"
      />
      {/* Subtle cool ice-tint shading along bottom of brim */}
      <path
        d="M12 28.2 L34 28.2"
        stroke="#dbe9f7"
        strokeWidth="1.8"
        strokeLinecap="round"
      />
    </svg>
  );
}

interface ButtonSnowCapProps {
  /** Compact variant for the small navbar Download pill */
  compact?: boolean;
  className?: string;
}

/**
 * Pillowy sculpted snowdrift cap resting naturally across the top edge of rounded buttons.
 */
export function ButtonSnowCap({ compact = false, className = "" }: ButtonSnowCapProps) {
  if (compact) {
    return (
      <svg
        viewBox="0 0 88 18"
        preserveAspectRatio="none"
        aria-hidden="true"
        className={`pointer-events-none select-none absolute -top-[4px] inset-x-[6px] h-[11px] w-[calc(100%-12px)] ${className}`}
      >
        <path
          d="M4 10 C4 4, 15 2, 26 4 C34 1, 48 1, 56 4 C66 2, 82 3, 84 9 C84 12, 79 13, 75 11 C71 10, 68 15, 63 14 C58 13, 55 10, 49 11 C43 12, 38 15, 33 13 C28 11, 24 10, 18 12 C12 14, 4 13, 4 10 Z"
          fill="#fffafd"
        />
        <path
          d="M12 5.5 C24 3, 38 3.2, 50 5 C62 3.4, 72 4, 78 6.5"
          fill="none"
          stroke="#d9ecff"
          strokeWidth="1.5"
          strokeLinecap="round"
          opacity="0.85"
        />
      </svg>
    );
  }

  return (
    <svg
      viewBox="0 0 180 28"
      preserveAspectRatio="none"
      aria-hidden="true"
      className={`pointer-events-none select-none absolute -top-[7px] inset-x-[10px] h-[17px] w-[calc(100%-20px)] ${className}`}
    >
      {/* Faint under-shadow so snow sits with depth on rose button */}
      <path
        d="M8 18 C12 22, 22 21, 28 19 C35 17, 41 25, 48 24 C55 23, 59 17, 68 18 C78 19, 86 24, 94 22 C102 20, 108 17, 118 19 C127 21, 134 25, 141 23 C148 21, 154 17, 162 19 C168 20, 173 19, 174 16 L6 16 Z"
        fill="rgba(27, 10, 18, 0.24)"
      />
      {/* Main pillowy snowdrift */}
      <path
        d="M6 15 C7 6, 20 3, 35 6 C46 1.5, 65 1, 80 5.5 C93 2, 112 1.5, 126 5.5 C140 2, 168 3, 174 13 C175 17, 168 19, 162 17 C154 14.5, 149 22, 141 21 C134 20, 129 14.5, 119 16 C109 17.5, 102 22, 94 20 C86 18, 79 14.5, 69 16 C59 17.5, 55 23, 47 21.5 C39 20, 35 14.5, 25 17 C16 19, 5 19, 6 15 Z"
        fill="#fffafd"
      />
      {/* Cool icy sheen on top ridge */}
      <path
        d="M16 9 C30 5, 50 4.5, 66 7.5 C86 4.2, 108 4.4, 128 7.5 C144 5, 158 5.5, 166 9.5"
        fill="none"
        stroke="#dceeff"
        strokeWidth="2.2"
        strokeLinecap="round"
        opacity="0.85"
      />
      {/* Crisp white crest sparkle */}
      <circle cx="48" cy="6.2" r="1.4" fill="#ffffff" />
      <circle cx="116" cy="5.8" r="1.2" fill="#ffffff" />
    </svg>
  );
}

interface MiniChristmasTreeProps {
  className?: string;
}

/**
 * Small handcrafted evergreen pine tree with warm gold star, soft snow-dusted boughs,
 * and subtle PookieM rose + warm gold ornaments. Completely static (zero GPU cost).
 */
export function MiniChristmasTree({ className = "h-12 w-10" }: MiniChristmasTreeProps) {
  return (
    <svg
      viewBox="0 0 64 80"
      aria-hidden="true"
      className={`pointer-events-none select-none ${className}`}
    >
      {/* Subtle ground snow mound */}
      <ellipse cx="32" cy="74" rx="20" ry="4" fill="#f2f6fb" opacity="0.92" />

      {/* Trunk */}
      <rect
        x="27"
        y="62"
        width="10"
        height="11"
        rx="2"
        fill="#5b3428"
        stroke="#1b0a12"
        strokeWidth="2"
      />

      {/* Bottom pine tier */}
      <path
        d="M32 34 L10 64 C19 67, 45 67, 54 64 Z"
        fill="#164736"
        stroke="#0f281f"
        strokeWidth="2"
        strokeLinejoin="round"
      />
      {/* Snow dusting on bottom tier */}
      <path
        d="M15 58 Q22 61 28 57 Q35 61 42 57 Q47 60 50 58"
        fill="none"
        stroke="#f7fbff"
        strokeWidth="3.2"
        strokeLinecap="round"
      />

      {/* Middle pine tier */}
      <path
        d="M32 22 L15 47 C23 50, 41 50, 49 47 Z"
        fill="#1d5c46"
        stroke="#0f281f"
        strokeWidth="2"
        strokeLinejoin="round"
      />
      {/* Snow dusting on middle tier */}
      <path
        d="M19 42 Q26 45 32 41 Q38 45 45 42"
        fill="none"
        stroke="#f7fbff"
        strokeWidth="3"
        strokeLinecap="round"
      />

      {/* Top pine tier */}
      <path
        d="M32 12 L21 31 C26 33, 38 33, 43 31 Z"
        fill="#277358"
        stroke="#0f281f"
        strokeWidth="2"
        strokeLinejoin="round"
      />
      <path
        d="M24 27 Q28 29 32 27 Q36 29 40 27"
        fill="none"
        stroke="#fffafd"
        strokeWidth="2.5"
        strokeLinecap="round"
      />

      {/* Delicate baubles matching PookieM rose + warm gold + pearl */}
      <circle cx="24" cy="52" r="2.8" fill="#ff4d7c" />
      <circle cx="39" cy="56" r="2.6" fill="#ffd982" />
      <circle cx="30" cy="48" r="2" fill="#fff7fa" />
      <circle cx="26" cy="37" r="2.4" fill="#ffd982" />
      <circle cx="37" cy="38" r="2.4" fill="#ff4d7c" />
      <circle cx="32" cy="24" r="1.9" fill="#ffe8aa" />

      {/* Warm golden star halo (simple translucent circle, no blur filter) */}
      <circle cx="32" cy="9.5" r="8.5" fill="#ffd982" opacity="0.22" />
      {/* 5-point topper star */}
      <path
        d="M32 2 L34.2 7.2 L39.8 7.6 L35.5 11.2 L36.9 16.6 L32 13.7 L27.1 16.6 L28.5 11.2 L24.2 7.6 L29.8 7.2 Z"
        fill="#ffd982"
        stroke="#7a4c08"
        strokeWidth="1.2"
        strokeLinejoin="round"
      />
    </svg>
  );
}
