"use client";

import React, { useEffect, useId, useRef, useState } from "react";
import {
  Heart,
  Sparkles,
  X,
  Send,
  Crown,
  Sliders,
  MessageCircle,
  Zap,
  Mic,
  MicOff,
  Plus,
  Volume2,
} from "lucide-react";
import {
  CoupleRole,
  MascotActionType,
  MascotPose,
  useWatchRoom,
} from "../context/RoomContext";
import { useAuth } from "../context/AuthContext";
import {
  RoomSettingsPanel,
  WatchTogetherIdlePanel,
} from "./ProfileRoomCard";

interface TravelingBowProps {
  heroAnchorRef: React.RefObject<HTMLSpanElement>;
  footerAnchorRef: React.RefObject<HTMLSpanElement>;
  active: boolean;
  pageKey?: string;
}

const QUICK_REACTIONS = ["❤️", "🎀", "🥹", "😂", "🍿", "🔥"];

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

function getPosterKey(el: HTMLElement): string {
  const section = el.closest("section");
  const heading = section?.querySelector("h2, h3")?.textContent?.trim() || "";
  const idPart =
    el.getAttribute("data-poster-key") ||
    el.getAttribute("href") ||
    el.closest("a[href]")?.getAttribute("href") ||
    el.textContent?.trim().slice(0, 32) ||
    "";
  return heading ? `${heading}|${idPart}` : idPart;
}

function findPosterByKey(key?: string): HTMLElement | null {
  if (!key) return null;
  const cards = document.querySelectorAll<HTMLElement>('[data-poster-card="true"]');
  for (let i = 0; i < cards.length; i++) {
    if (getPosterKey(cards[i]) === key) return cards[i];
  }
  // Fallback: match by href suffix alone if section heading text wasn't present on an alternate view
  const pipeIdx = key.indexOf("|");
  if (pipeIdx > 0) {
    const bare = key.slice(pipeIdx + 1);
    for (let i = 0; i < cards.length; i++) {
      const k = getPosterKey(cards[i]);
      if (k.endsWith(`|${bare}`) || k === bare) return cards[i];
    }
  }
  return null;
}

function findNearestPosterAnchor(yPx: number): { nearKey: string; nearRelY: number } | null {
  const cards = document.querySelectorAll<HTMLElement>('[data-poster-card="true"]');
  let bestEl: HTMLElement | null = null;
  let bestDist = Infinity;
  let bestRect: DOMRect | null = null;

  for (let i = 0; i < cards.length; i++) {
    const r = cards[i].getBoundingClientRect();
    if (r.width < 20 || r.height < 20) continue;
    const midY = r.top + r.height * 0.5;
    const dist = Math.abs(midY - yPx);
    if (dist < bestDist) {
      bestDist = dist;
      bestEl = cards[i];
      bestRect = r;
    }
  }

  if (!bestEl || !bestRect) return null;
  const nearKey = getPosterKey(bestEl);
  if (!nearKey) return null;
  return {
    nearKey,
    nearRelY: Math.max(-2, Math.min(2, (yPx - bestRect.top) / Math.max(1, bestRect.height))),
  };
}

type CartoonFxKind = "clash" | "twinkle" | "heart" | "swirl" | "blush";

function CartoonFxSvg({ kind }: { kind: CartoonFxKind }) {
  if (kind === "clash") {
    return (
      <svg viewBox="0 0 40 40" className="w-8 h-8 overflow-visible drop-shadow-[0_2px_0_#1b0a12]">
        <path
          d="M20 2L24 12L35 7L28 17L38 22L27 25L32 35L21 29L15 38L14 27L3 28L12 19L4 10L15 14L20 2Z"
          fill="#ffd166"
          stroke="#1b0a12"
          strokeWidth="2.4"
          strokeLinejoin="round"
        />
        <path
          d="M20 11L22 17L28 15L24 20L29 24L22 24L20 30L18 24L12 24L16 19L12 14L18 17L20 11Z"
          fill="#ff4d7c"
        />
      </svg>
    );
  }
  if (kind === "twinkle") {
    return (
      <svg viewBox="0 0 32 32" className="w-6 h-6 overflow-visible drop-shadow-[0_2px_0_#1b0a12]">
        <path
          d="M16 2C17.2 10.5 21.5 14.8 30 16C21.5 17.2 17.2 21.5 16 30C14.8 21.5 10.5 17.2 2 16C10.5 14.8 14.8 10.5 16 2Z"
          fill="#ffd166"
          stroke="#1b0a12"
          strokeWidth="2.2"
          strokeLinejoin="round"
        />
      </svg>
    );
  }
  if (kind === "swirl") {
    return (
      <svg viewBox="0 0 40 32" className="w-7 h-6 overflow-visible drop-shadow-[0_1.5px_0_#1b0a12]">
        <path
          d="M4 22C10 10 22 24 28 12C31 7 36 9 35 14C34 19 28 18 29 14"
          fill="none"
          stroke="#ff4d7c"
          strokeWidth="3.2"
          strokeLinecap="round"
        />
        <path
          d="M4 22C10 10 22 24 28 12C31 7 36 9 35 14"
          fill="none"
          stroke="#fffafc"
          strokeWidth="1.2"
          strokeLinecap="round"
        />
      </svg>
    );
  }
  if (kind === "blush") {
    return (
      <svg viewBox="0 0 36 28" className="w-7 h-5 overflow-visible drop-shadow-[0_2px_0_#1b0a12]">
        <path
          d="M11 22C6 22 3 18 5 13C6.5 9.5 11 9 13.5 11C15.5 7 21.5 7 23.5 11C27 9.5 31 11.5 31 16C31 19.8 28 22 24 22H11Z"
          fill="#f7dce6"
          stroke="#1b0a12"
          strokeWidth="2.2"
          strokeLinejoin="round"
        />
        <circle cx="13" cy="16" r="1.5" fill="#ff4d7c" />
        <circle cx="23" cy="16" r="1.5" fill="#ff4d7c" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 32 32" className="w-6 h-6 overflow-visible drop-shadow-[0_2px_0_#1b0a12]">
      <path
        d="M16 27.5C16 27.5 4.5 20.5 4.5 12C4.5 7.8 7.8 5 11.4 5C13.6 5 15.2 6.2 16 7.8C16.8 6.2 18.4 5 20.6 5C24.2 5 27.5 7.8 27.5 12C27.5 20.5 16 27.5 16 27.5Z"
        fill="#ff4d7c"
        stroke="#1b0a12"
        strokeWidth="2.4"
        strokeLinejoin="round"
      />
      <path
        d="M9.5 10.5C9.5 9.2 10.6 8.3 11.9 8.3"
        stroke="#fffafc"
        strokeWidth="2"
        strokeLinecap="round"
      />
    </svg>
  );
}

function computeInteractionDelta(
  action: MascotActionType,
  role: CoupleRole,
  p: number
): {
  dx: number;
  dy: number;
  rot: number;
  anim: "flying" | "perched" | "wafting" | "shy";
  scaleXMult: number;
  scaleYMult: number;
} {
  const env = Math.sin(p * Math.PI);
  if (action === "fight") {
    const sign = role === "poriki" ? 1 : -1;
    // Anticipation pull-back (0..0.14) -> energetic cartoon spiral & bouncy nose-clashes
    if (p < 0.14) {
      const wind = p / 0.14;
      return {
        dx: sign * 10 * wind,
        dy: 4 * wind,
        rot: sign * 16 * wind,
        anim: "flying",
        scaleXMult: 1 + 0.12 * wind,
        scaleYMult: 1 - 0.1 * wind,
      };
    }
    const q = (p - 0.14) / 0.86;
    const bounce = Math.abs(Math.sin(q * Math.PI * 5));
    return {
      dx: Math.cos(q * Math.PI * 5) * 20 * sign * Math.sin(q * Math.PI),
      dy: -24 * Math.sin(q * Math.PI) + Math.sin(q * Math.PI * 4) * 14 * sign,
      rot: sign * Math.sin(q * Math.PI * 6) * 28,
      anim: bounce > 0.72 ? "wafting" : "flying",
      scaleXMult: 1 + (bounce > 0.8 ? 0.2 : -0.06 * env),
      scaleYMult: 1 + (bounce > 0.8 ? -0.14 : 0.16 * env),
    };
  }
  if (action === "impress") {
    if (role === "poriki") {
      // Smooth cartoon figure-8 courtship hover + chest puff
      return {
        dx: Math.sin(p * Math.PI * 4) * 32 * env,
        dy: (-16 + Math.cos(p * Math.PI * 2) * 12) * env,
        rot: Math.sin(p * Math.PI * 4) * 26,
        anim: "wafting",
        scaleXMult: 1 + 0.18 * env,
        scaleYMult: 1 + 0.14 * env,
      };
    }
    // Female Butterfly: coy turn-away blush (0..0.6), then happy bouncy hops (0.6..1.0)
    const accepted = p >= 0.6;
    const hop = accepted ? Math.abs(Math.sin((p - 0.6) * Math.PI * 5)) : 0;
    return {
      dx: accepted ? 0 : Math.sin(p * Math.PI * 3) * 9,
      dy: accepted ? -hop * 14 : 0,
      rot: accepted ? 14 * Math.sin((p - 0.6) * Math.PI * 4) : -18 * Math.sin(p * Math.PI),
      anim: accepted ? "flying" : "shy",
      scaleXMult: accepted ? 1 - 0.08 * hop : 0.94,
      scaleYMult: accepted ? 1 + 0.18 * hop : 1.04,
    };
  }
  if (action === "cuddle") {
    const sign = role === "poriki" ? -1 : 1;
    const squeeze = Math.sin(p * Math.PI * 3);
    return {
      dx: sign * 10 * env,
      dy: squeeze * 6 * env,
      rot: sign * -16 * env,
      anim: p < 0.72 ? "wafting" : "perched",
      scaleXMult: 1 + 0.14 * env,
      scaleYMult: 1 + 0.08 * env,
    };
  }
  return {
    dx: 14 * env,
    dy: -10 * env,
    rot: 18 * env,
    anim: "shy",
    scaleXMult: 0.95,
    scaleYMult: 1.05,
  };
}

function findAnchorElement(
  role: CoupleRole,
  kind: "hero" | "footer",
  heroAnchorRef: React.RefObject<HTMLSpanElement>,
  footerAnchorRef: React.RefObject<HTMLSpanElement>
): HTMLElement | null {
  if (role === "pookie") {
    const primary = kind === "hero" ? heroAnchorRef.current : footerAnchorRef.current;
    if (primary && primary.getBoundingClientRect().width > 0) return primary;
    const selector =
      kind === "hero" ? '[data-bow-hero-anchor="true"]' : '[data-bow-footer-anchor="true"]';
    const els = document.querySelectorAll<HTMLElement>(selector);
    for (let i = 0; i < els.length; i++) {
      if (els[i].getBoundingClientRect().width > 0) return els[i];
    }
    return primary;
  }

  const selector =
    kind === "hero" ? '[data-bat-hero-anchor="true"]' : '[data-bat-footer-anchor="true"]';
  const els = document.querySelectorAll<HTMLElement>(selector);
  for (let i = 0; i < els.length; i++) {
    if (els[i].getBoundingClientRect().width > 0) return els[i];
  }
  return els[0] || null;
}

/**
 * Cute Batman-inspired black Bat vector SVG for Poriki (Male),
 * matching PookieBowSvg's flapping left/right wings and neo-brutalist outline.
 */
export function PorikiBatSvg({
  mood = "normal",
  sizeClass = "w-10 h-8",
}: {
  mood?: MascotActionType | "normal";
  sizeClass?: string;
}) {
  const isFight = mood === "fight";
  const isLove = mood === "cuddle" || mood === "impress";
  return (
    <svg
      viewBox="0 0 64 48"
      className={`${sizeClass} overflow-visible drop-shadow-[0_2px_0_rgba(255,250,252,0.75)]`}
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
    >
      {/* Left scalloped Batman wing */}
      <g className="bow-wing-left">
        <path
          d="M27 24C21 12 9 8 4 14C7 19 6 23 3 27C9 26 12 31 14 35C18 30 22 30 26 27Z"
          fill="#1b0a12"
          stroke="#fffafc"
          strokeWidth="1.8"
          strokeLinejoin="round"
        />
        <path
          d="M11 16C15 16 19 19 22 23"
          stroke="#ff4d7c"
          strokeWidth="1.8"
          strokeLinecap="round"
          strokeOpacity="0.65"
        />
      </g>

      {/* Right scalloped Batman wing */}
      <g className="bow-wing-right">
        <path
          d="M37 24C43 12 55 8 60 14C57 19 58 23 61 27C55 26 52 31 50 35C46 30 42 30 38 27Z"
          fill="#1b0a12"
          stroke="#fffafc"
          strokeWidth="1.8"
          strokeLinejoin="round"
        />
        <path
          d="M53 16C49 16 45 19 42 23"
          stroke="#ff4d7c"
          strokeWidth="1.8"
          strokeLinecap="round"
          strokeOpacity="0.65"
        />
      </g>

      {/* Cute Bat Ears & Head */}
      <path
        d="M26 19L24 9L30 15H34L40 9L38 19C39.5 21.5 39.5 27 36.5 30C34 32.2 30 32.2 27.5 30C24.5 27 24.5 21.5 26 19Z"
        fill="#1b0a12"
        stroke="#fffafc"
        strokeWidth="1.8"
        strokeLinejoin="round"
      />

      {/* Dynamic Cartoon Expressions */}
      {isLove ? (
        <>
          <path d="M27.7 21.5C28.4 19.7 30.2 19.7 30.9 21.5" stroke="#fffafc" strokeWidth="1.8" strokeLinecap="round" />
          <path d="M33.1 21.5C33.8 19.7 35.6 19.7 36.3 21.5" stroke="#fffafc" strokeWidth="1.8" strokeLinecap="round" />
          <circle cx="27.2" cy="23.2" r="1.4" fill="#ff4d7c" fillOpacity="0.7" />
          <circle cx="36.8" cy="23.2" r="1.4" fill="#ff4d7c" fillOpacity="0.7" />
        </>
      ) : isFight ? (
        <>
          <circle cx="29.3" cy="21.5" r="1.6" fill="#fffafc" />
          <circle cx="34.7" cy="21.5" r="1.6" fill="#fffafc" />
          <path d="M27.5 18.6L31 20.2" stroke="#ff4d7c" strokeWidth="1.6" strokeLinecap="round" />
          <path d="M36.5 18.6L33 20.2" stroke="#ff4d7c" strokeWidth="1.6" strokeLinecap="round" />
        </>
      ) : (
        <>
          <circle cx="29.3" cy="21" r="1.7" fill="#fffafc" />
          <circle cx="34.7" cy="21" r="1.7" fill="#fffafc" />
        </>
      )}

      {/* Pink Heart Crest */}
      <path
        d="M32 28.4C32 28.4 29.4 26.8 29.4 25.3C29.4 24.5 30 24 30.8 24C31.3 24 31.8 24.3 32 24.7C32.2 24.3 32.7 24 33.2 24C34 24 34.6 24.5 34.6 25.3C34.6 26.8 32 28.4 32 28.4Z"
        fill="#ff4d7c"
      />
    </svg>
  );
}

/**
 * Custom 3D hinged-wing PookieM Rose butterfly (matches StoryBow on /get-app).
 * Wired to parent .is-flying, .is-perched, .is-wafting, and .is-shy state classes.
 */
export function PookieBowSvg({
  mood = "normal",
  sizeClass = "w-9 h-7",
}: {
  mood?: MascotActionType | "normal";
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

/**
 * Interactive Traveling PookieM Butterfly Bow:
 * - Follows scroll smoothly and perches on movie posters when paused
 * - Tapping or long-pressing the butterfly opens a Watch Together Create/Join Room menu
 */
export function TravelingBow({
  heroAnchorRef,
  footerAnchorRef,
  active,
  pageKey,
}: TravelingBowProps) {
  const pageKeyRef = useRef<string | undefined>(pageKey);
  pageKeyRef.current = pageKey;
  const { user, requireAuth } = useAuth();
  const {
    roomId,
    isHost,
    myRole,
    partnerName,
    partnerRole,
    messages,
    unreadCount,
    clearUnread,
    partnerTyping,
    floatingReactions,
    sendChat,
    sendTyping,
    sendReaction,
    broadcastMascotPose,
    sendMascotAction,
    subscribePartnerMascot,
    subscribeMascotAction,
    micEnabled,
    partnerMicEnabled,
    isSpeaking,
    partnerSpeaking,
    voiceError,
    toggleMic,
    clientId,
  } = useWatchRoom();

  const localCharacter: CoupleRole = roomId ? myRole : "pookie";
  const partnerCharacter: CoupleRole | null =
    roomId && partnerRole
      ? partnerRole === localCharacter
        ? localCharacter === "pookie"
          ? "poriki"
          : "pookie"
        : partnerRole
      : null;

  const bowRef = useRef<HTMLDivElement>(null);
  const partnerBowRef = useRef<HTMLDivElement>(null);
  const partnerPoseRef = useRef<MascotPose | null>(null);
  const myPerchRef = useRef<{ key: string; useLeft: boolean } | null>(null);
  const broadcastPoseFnRef = useRef(broadcastMascotPose);
  broadcastPoseFnRef.current = broadcastMascotPose;
  const sendActionFnRef = useRef(sendMascotAction);
  sendActionFnRef.current = sendMascotAction;
  const forceEmitPoseRef = useRef<(() => void) | null>(null);
  const ensureLocalLoopRef = useRef<(() => void) | null>(null);
  const ensurePartnerLoopRef = useRef<(() => void) | null>(null);
  const localScreenRef = useRef<{ x: number; y: number; visible: boolean; isPerched: boolean }>({
    x: 0,
    y: 0,
    visible: false,
    isPerched: false,
  });
  const partnerScreenRef = useRef<{ x: number; y: number; visible: boolean; isPerched: boolean }>({
    x: 0,
    y: 0,
    visible: false,
    isPerched: false,
  });
  const interactionRef = useRef<{
    action: MascotActionType;
    start: number;
    duration: number;
    meetX: number;
    meetY: number;
    manual: boolean;
  } | null>(null);
  const lastAutoInteractRef = useRef<number>(0);
  const autoCycleIdxRef = useRef<number>(0);

  const [sparks, setSparks] = useState<Array<{ id: string; kind: CartoonFxKind; x: number; y: number }>>(
    []
  );
  const [activeMood, setActiveMood] = useState<MascotActionType | "normal">("normal");
  const moodTimerRef = useRef<number>(0);
  const longPressTimerRef = useRef<number>(0);
  const didLongPressRef = useRef<boolean>(false);
  const lastTouchOpenRef = useRef<number>(0);
  const chatEndRef = useRef<HTMLDivElement>(null);
  const lastTypingEmitRef = useRef<number>(0);

  const [menuOpen, setMenuOpen] = useState(false);
  const [wheelOpen, setWheelOpen] = useState(false);
  const [wheelHint, setWheelHint] = useState<string | null>(null);
  const [activeRoomPanel, setActiveRoomPanel] = useState<"chat" | "settings">("chat");
  const [chatInput, setChatInput] = useState("");

  useEffect(() => {
    if (menuOpen && roomId && activeRoomPanel === "chat") {
      clearUnread();
      chatEndRef.current?.scrollIntoView({ behavior: "smooth" });
    }
  }, [menuOpen, roomId, activeRoomPanel, messages.length, clearUnread]);

  // Immediately share live position when partner connects or user switches page/tab
  useEffect(() => {
    if (roomId && partnerRole) {
      forceEmitPoseRef.current?.();
    }
  }, [roomId, partnerRole]);

  useEffect(() => {
    if (!roomId || !active) return;
    ensurePartnerLoopRef.current?.();
    const t = window.setTimeout(() => {
      forceEmitPoseRef.current?.();
      ensurePartnerLoopRef.current?.();
    }, 60);
    return () => window.clearTimeout(t);
  }, [roomId, active, pageKey]);

  const spawnSparksAt = (kinds: CartoonFxKind[], x: number, y: number) => {
    if (typeof window === "undefined") return;
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const safeX = Math.max(28, Math.min(vw - 28, x));
    const safeY = Math.max(48, Math.min(vh - 48, y));
    kinds.forEach((kind, idx) => {
      const sid = `${Date.now()}_${idx}_${Math.random().toString(36).slice(2, 5)}`;
      const jitterX = (idx - 0.5) * 28;
      window.setTimeout(() => {
        setSparks((prev) => [
          ...prev.slice(-6),
          { id: sid, kind, x: safeX + jitterX, y: safeY - idx * 8 },
        ]);
        window.setTimeout(() => {
          setSparks((prev) => prev.filter((s) => s.id !== sid));
        }, 1350);
      }, idx * 240);
    });
  };

  // Subscribe to synchronized Bat-Butterfly playful cartoon behaviors (fight, impress, cuddle, shy)
  useEffect(() => {
    if (!roomId || !active) return;
    return subscribeMascotAction((ev) => {
      const duration =
        ev.action === "impress"
          ? 3000
          : ev.action === "fight"
          ? 2300
          : ev.action === "cuddle"
          ? 2400
          : 1400;
      const loc = localScreenRef.current;
      const par = partnerScreenRef.current;
      const dist = Math.hypot(par.x - loc.x, par.y - loc.y);
      const meetX = par.visible && dist < 130 ? (loc.x + par.x) / 2 : loc.x || window.innerWidth * 0.5;
      const meetY = par.visible && dist < 130 ? (loc.y + par.y) / 2 : loc.y || window.innerHeight * 0.35;

      setActiveMood(ev.action);
      if (moodTimerRef.current) window.clearTimeout(moodTimerRef.current);
      moodTimerRef.current = window.setTimeout(() => setActiveMood("normal"), duration);

      interactionRef.current = {
        action: ev.action,
        start: performance.now(),
        duration,
        meetX,
        meetY,
        manual: dist > 130 || !par.visible,
      };
      ensureLocalLoopRef.current?.();
      ensurePartnerLoopRef.current?.();

      if (ev.action === "fight") {
        spawnSparksAt(["clash", "clash"], meetX, meetY - 12);
      } else if (ev.action === "impress") {
        spawnSparksAt(["swirl", "twinkle"], meetX, meetY - 16);
        window.setTimeout(() => spawnSparksAt(["heart", "twinkle"], meetX, meetY - 16), 1650);
      } else if (ev.action === "cuddle") {
        spawnSparksAt(["heart", "heart"], meetX, meetY - 14);
      } else {
        spawnSparksAt(["blush"], meetX, meetY - 12);
      }
    });
  }, [roomId, active, subscribeMascotAction]);

  const openButterflyMenu = () => {
    if (!roomId && !user) {
      requireAuth("Sign in to create or join a Couple Room", () => {
        setWheelOpen(false);
        setMenuOpen(true);
      });
      return;
    }
    setWheelOpen(false);
    if (roomId) {
      clearUnread();
    }
    setMenuOpen(true);
    try {
      navigator.vibrate?.(16);
    } catch {}
  };

  const openRoundEmoteWheel = () => {
    setMenuOpen(false);
    setWheelHint(null);
    setWheelOpen(true);
    try {
      navigator.vibrate?.(25);
    } catch {}
  };

  const handleTouchStart = () => {
    didLongPressRef.current = false;
    if (longPressTimerRef.current) window.clearTimeout(longPressTimerRef.current);
    longPressTimerRef.current = window.setTimeout(() => {
      didLongPressRef.current = true;
      lastTouchOpenRef.current = Date.now();
      if (roomId) {
        openRoundEmoteWheel();
      } else {
        openButterflyMenu();
      }
    }, 320);
  };

  const handleTouchEnd = (e: React.TouchEvent) => {
    e.stopPropagation();
    if (longPressTimerRef.current) {
      window.clearTimeout(longPressTimerRef.current);
      longPressTimerRef.current = 0;
    }
    if (didLongPressRef.current) {
      didLongPressRef.current = false;
      return;
    }
    if (Date.now() - lastTouchOpenRef.current > 360) {
      lastTouchOpenRef.current = Date.now();
      openButterflyMenu();
    }
  };

  const handleMouseDown = (e: React.MouseEvent) => {
    if (e.button !== 0 || !roomId) return;
    didLongPressRef.current = false;
    if (longPressTimerRef.current) window.clearTimeout(longPressTimerRef.current);
    longPressTimerRef.current = window.setTimeout(() => {
      didLongPressRef.current = true;
      lastTouchOpenRef.current = Date.now();
      openRoundEmoteWheel();
    }, 340);
  };

  const handleMouseUp = () => {
    if (longPressTimerRef.current) {
      window.clearTimeout(longPressTimerRef.current);
      longPressTimerRef.current = 0;
    }
  };

  const handleClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (didLongPressRef.current) {
      didLongPressRef.current = false;
      return;
    }
    if (Date.now() - lastTouchOpenRef.current < 500) return;
    openButterflyMenu();
  };

  const handleContextMenu = (e: React.MouseEvent) => {
    if (!roomId) return;
    e.preventDefault();
    e.stopPropagation();
    openRoundEmoteWheel();
  };

  const handleSendChat = (e: React.FormEvent) => {
    e.preventDefault();
    if (!chatInput.trim()) return;
    sendChat(chatInput);
    setChatInput("");
    sendTyping(false);
  };

  useEffect(() => {
    if (!active) return;
    const bow = bowRef.current;
    if (!bow) return;

    const prefersReduced =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    let rafId = 0;
    let idleTimer = 0;
    let lastFrameTime = 0;
    let initialized = false;

    const restRot = localCharacter === "poriki" ? -18 : 18;
    const cur = { x: 0, y: 0, rot: restRot, scale: 1 };
    let perchTarget: {
      el: HTMLElement;
      useLeft: boolean;
      key: string;
      fromHoriz?: boolean;
    } | null = null;
    let perchSettled = false;
    let currentInFlightZone = false;
    let horizFlight: {
      scroller: HTMLElement;
      targetX: number;
      tilt: number;
      until: number;
    } | null = null;
    const lastScrollLeftMap = new WeakMap<HTMLElement, number>();
    let lastEmitTs = 0;
    let lastEmittedMode = "";

    const getRouteTarget = (now: number) => {
      const heroEl = findAnchorElement(
        localCharacter,
        "hero",
        heroAnchorRef,
        footerAnchorRef
      );
      const footerEl = findAnchorElement(
        localCharacter,
        "footer",
        heroAnchorRef,
        footerAnchorRef
      );
      if (!heroEl || !footerEl) return null;

      const vh = window.innerHeight;
      const vw = window.innerWidth;
      const heroRect = heroEl.getBoundingClientRect();
      const footerRect = footerEl.getBoundingClientRect();

      const heroX = heroRect.left + heroRect.width / 2;
      const heroY = heroRect.top + heroRect.height / 2;
      const footerX = footerRect.left + footerRect.width / 2;
      const footerY = footerRect.top + footerRect.height / 2;

      const heroScale = Math.max(0.78, heroRect.width / 26);
      const footerScale = Math.max(1.25, footerRect.width / 26);

      const scrollY = window.scrollY || 0;
      const docHeight = document.documentElement.scrollHeight;
      const maxScroll = Math.max(1, docHeight - vh);
      const scrollPct = Math.max(0, Math.min(1, scrollY / maxScroll));
      const remainingBottom = Math.max(0, maxScroll - scrollY);

      // On short pages (e.g. mobile Sign-In / Sign-Up), keep mascot locked at top PookieM until user actually scrolls down
      const canScrollMeaningfully = maxScroll > 80;
      const detachEnd = Math.min(120, Math.max(48, maxScroll * 0.45));
      const detachT = canScrollMeaningfully ? smoothstep(8, detachEnd, scrollY) : 0;
      const byFooterPos = smoothstep(vh + 10, vh - 110, footerY);
      const byBottomDist = smoothstep(210, 40, remainingBottom);
      const landGate = canScrollMeaningfully
        ? smoothstep(14, Math.min(96, detachEnd), scrollY)
        : 0;
      const landT = canScrollMeaningfully ? Math.max(byFooterPos, byBottomDist) * landGate : 0;

      const isAtHero = detachT <= 0.02;
      const isAtFooter = landT >= 0.98;
      const inFlightZone = detachT > 0.12 && landT < 0.88;

      if (perchTarget && (inFlightZone || perchTarget.fromHoriz)) {
        const cardRect = perchTarget.el.getBoundingClientRect();
        if (
          cardRect.width > 20 &&
          cardRect.bottom > 40 &&
          cardRect.top < vh &&
          cardRect.right > 32 &&
          cardRect.left < vw - 32
        ) {
          const safeUseLeft =
            cardRect.left < 28 ? false : cardRect.right > vw - 28 ? true : perchTarget.useLeft;
          const tx = safeUseLeft ? cardRect.left + 12 : cardRect.right - 12;
          const ty = cardRect.top + 4;
          const trot = safeUseLeft ? -20 : 20;
          myPerchRef.current = { key: perchTarget.key, useLeft: safeUseLeft };
          return {
            x: tx,
            y: ty,
            rot: trot,
            scale: heroScale * 0.96,
            isAtHero: false,
            isAtFooter: false,
            inFlightZone: true,
            isPerching: true,
            heroScale,
            scrollPct,
            perchKey: perchTarget.key,
            perchUseLeft: safeUseLeft,
          };
        }
        myPerchRef.current = null;
        perchTarget = null;
      } else {
        myPerchRef.current = null;
      }

      if (horizFlight && now < horizFlight.until) {
        const sRect = horizFlight.scroller.getBoundingClientRect();
        if (sRect.width > 40 && sRect.bottom > 60 && sRect.top < vh - 40) {
          const hoverY =
            Math.max(76, Math.min(vh - 96, sRect.top + 14)) +
            Math.cos(now * 0.007) * 5;
          const hoverX =
            horizFlight.targetX + Math.sin(now * 0.006) * 6;
          return {
            x: hoverX,
            y: hoverY,
            rot: horizFlight.tilt,
            scale: heroScale * 1.18,
            isAtHero: false,
            isAtFooter: false,
            inFlightZone: true,
            isPerching: false,
            heroScale,
            scrollPct,
            perchKey: undefined,
            perchUseLeft: undefined,
          };
        }
        horizFlight = null;
      }

      const flightWeight = detachT * (1 - landT);
      const phaseOffset = localCharacter === "poriki" ? Math.PI : 0;
      const swayX =
        Math.sin(scrollPct * Math.PI * 3.5 + phaseOffset) * Math.min(vw * 0.28, 220);
      const flutterY = Math.cos(scrollPct * Math.PI * 7 + phaseOffset) * 14;
      const liveWobbleX = Math.sin(now * 0.0045 + phaseOffset) * 8 * flightWeight;
      const liveWobbleY = Math.cos(now * 0.0062 + phaseOffset) * 7 * flightWeight;

      const floatX = vw * 0.5 + swayX + liveWobbleX;
      const floatY = lerp(vh * 0.25, vh * 0.56, scrollPct) + flutterY + liveWobbleY;

      const bankTilt =
        Math.cos(scrollPct * Math.PI * 3.5 + phaseOffset) * 24 +
        Math.sin(now * 0.005) * 6;
      const floatScale = heroScale * (1.24 + Math.sin(scrollPct * Math.PI) * 0.15);

      const midX = lerp(heroX, floatX, detachT);
      const midY = lerp(heroY, floatY, detachT);
      const midRot = lerp(restRot, bankTilt, detachT);
      const midScale = lerp(heroScale, floatScale, detachT);

      return {
        x: lerp(midX, footerX, landT),
        y: lerp(midY, footerY, landT),
        rot: lerp(midRot, restRot, landT),
        scale: lerp(midScale, footerScale, landT),
        isAtHero,
        isAtFooter,
        inFlightZone,
        isPerching: false,
        heroScale,
        scrollPct,
        perchKey: undefined,
        perchUseLeft: undefined,
      };
    };

    const pickNearestPoster = (preferredScroller?: HTMLElement) => {
      if (prefersReduced) return;
      const target = getRouteTarget(performance.now());
      const fromHoriz = Boolean(preferredScroller);
      if (!target || (!target.inFlightZone && !fromHoriz)) return;

      const vh = window.innerHeight;
      const vw = window.innerWidth;
      const scopeRoot: ParentNode = preferredScroller || document;
      const cards = scopeRoot.querySelectorAll<HTMLElement>('[data-poster-card="true"]');
      if (cards.length === 0) return;

      let bestDist = Infinity;
      let chosen: {
        el: HTMLElement;
        useLeft: boolean;
        key: string;
        fromHoriz?: boolean;
      } | null = null;

      cards.forEach((card) => {
        const rect = card.getBoundingClientRect();
        if (
          rect.width < 40 ||
          rect.top < 76 ||
          rect.top > vh - 130 ||
          rect.right < 56 ||
          rect.left > vw - 56
        ) {
          return;
        }

        // Prefer corners safely inside viewport margins so wings never clip at the screen edge
        const useLeft =
          rect.left < 28
            ? false
            : rect.right > vw - 28
            ? true
            : rect.left > vw * 0.45;
        const tx = useLeft ? rect.left + 12 : rect.right - 12;
        const ty = rect.top + 4;
        const dx = tx - cur.x;
        const dy = ty - cur.y;
        const dist = dx * dx + dy * dy;

        if (dist < bestDist) {
          bestDist = dist;
          chosen = { el: card, useLeft, key: getPosterKey(card), fromHoriz };
        }
      });

      if (chosen) {
        horizFlight = null;
        perchTarget = chosen;
        perchSettled = false;
        ensureLoop();
      }
    };

    const emitPose = (target: NonNullable<ReturnType<typeof getRouteTarget>>, now: number, force = false) => {
      if (!roomId) return;
      const mode: MascotPose["mode"] = target.isPerching
        ? "perched"
        : target.isAtHero
        ? "hero"
        : target.isAtFooter
        ? "footer"
        : "flying";
      const minInterval = mode === "flying" ? 75 : 950;
      if (!force && mode === lastEmittedMode && now - lastEmitTs < minInterval) return;

      lastEmitTs = now;
      lastEmittedMode = mode;
      const vw = Math.max(1, window.innerWidth);
      const vh = Math.max(1, window.innerHeight);
      const docH = Math.max(vh, document.documentElement.scrollHeight);
      const curDocY = (window.scrollY || 0) + cur.y;
      const near = mode === "flying" ? findNearestPosterAnchor(cur.y) : null;
      broadcastPoseFnRef.current({
        role: localCharacter,
        mode,
        xPct: Math.max(0.03, Math.min(0.97, cur.x / vw)),
        yPct: Math.max(0.03, Math.min(0.97, cur.y / vh)),
        docPct: Math.max(0, Math.min(1, curDocY / docH)),
        scrollPct: target.scrollPct,
        rot: cur.rot,
        scale: cur.scale / Math.max(0.6, target.heroScale),
        perchKey: target.perchKey,
        perchUseLeft: target.perchUseLeft,
        nearKey: near?.nearKey,
        nearRelY: near?.nearRelY,
        routePath:
          pageKeyRef.current ||
          (typeof window !== "undefined" ? window.location.pathname : "/"),
      });
    };

    const tick = (now: number) => {
      rafId = 0;
      if (!bow) return;

      const target = getRouteTarget(now);
      if (!target) return;
      currentInFlightZone = target.inFlightZone;

      if (prefersReduced) {
        bow.classList.remove("is-flying", "is-perched");
        bow.style.opacity = "1";
        bow.style.transform = `translate3d(${target.x.toFixed(1)}px, ${target.y.toFixed(
          1
        )}px, 0) translate(-50%, -50%) rotate(${target.rot.toFixed(
          2
        )}deg) scale(${target.scale.toFixed(3)})`;
        return;
      }

      if (!initialized) {
        cur.x = target.x;
        cur.y = target.y;
        cur.rot = target.rot;
        cur.scale = target.scale;
        initialized = true;
        lastFrameTime = now;
      }

      const dt = Math.min(0.05, Math.max(0.001, (now - lastFrameTime) / 1000));
      lastFrameTime = now;

      const speed = target.isPerching
        ? 2.4
        : target.isAtHero || target.isAtFooter
        ? 12
        : 7.2;
      const alpha = 1 - Math.exp(-dt * speed);

      const distBefore = Math.hypot(target.x - cur.x, target.y - cur.y);
      const landingFlutter =
        target.isPerching && distBefore > 3
          ? Math.sin(now * 0.009) * Math.min(2.2, distBefore * 0.025)
          : 0;

      cur.x = lerp(cur.x, target.x, alpha) + landingFlutter;
      cur.y = lerp(cur.y, target.y, alpha) - Math.abs(landingFlutter) * 0.4;
      cur.rot = lerp(cur.rot, target.rot + landingFlutter * 3, alpha);
      cur.scale = lerp(cur.scale, target.scale, alpha);

      const distToTarget = Math.hypot(target.x - cur.x, target.y - cur.y);

      localScreenRef.current = {
        x: cur.x,
        y: cur.y,
        visible: true,
        isPerched: Boolean(target.isPerching || target.isAtHero || target.isAtFooter),
      };

      const act = interactionRef.current;
      let activeDance: ReturnType<typeof computeInteractionDelta> | null = null;
      if (act) {
        const elapsed = now - act.start;
        if (elapsed >= 0 && elapsed < act.duration) {
          activeDance = computeInteractionDelta(act.action, localCharacter, elapsed / act.duration);
        } else if (elapsed >= act.duration) {
          interactionRef.current = null;
        }
      }

      bow.classList.remove("is-flying", "is-perched", "is-wafting", "is-shy");
      if (activeDance) {
        bow.classList.add(`is-${activeDance.anim}`);
      } else if (target.isPerching) {
        if (distToTarget < 2.2) {
          perchSettled = true;
          cur.x = target.x;
          cur.y = target.y;
          cur.rot = target.rot;
          cur.scale = target.scale;
          bow.classList.add("is-perched");
        } else {
          bow.classList.add("is-flying");
        }
      } else if (target.isAtHero || target.isAtFooter) {
        if (distToTarget < 1.2) {
          cur.x = target.x;
          cur.y = target.y;
          cur.rot = target.rot;
          cur.scale = target.scale;
        } else {
          bow.classList.add("is-flying");
        }
      } else {
        bow.classList.add("is-flying");
      }

      const renderX = cur.x + (activeDance?.dx || 0);
      const renderY = cur.y + (activeDance?.dy || 0);
      const renderRot = cur.rot + (activeDance?.rot || 0);
      const renderScaleX = cur.scale * (activeDance?.scaleXMult || 1);
      const renderScaleY = cur.scale * (activeDance?.scaleYMult || 1);

      bow.style.opacity = "1";
      bow.style.transform = `translate3d(${renderX.toFixed(1)}px, ${renderY.toFixed(
        1
      )}px, 0) translate(-50%, -50%) rotate(${renderRot.toFixed(
        2
      )}deg) scale(${renderScaleX.toFixed(3)}, ${renderScaleY.toFixed(3)})`;

      emitPose(target, now);

      const needsMoreFrames =
        Boolean(activeDance) ||
        (!target.isAtHero && !target.isAtFooter && !perchSettled) ||
        distToTarget > 0.8;

      if (needsMoreFrames) {
        rafId = window.requestAnimationFrame(tick);
      }
    };

    const ensureLoop = () => {
      if (!rafId) {
        lastFrameTime = performance.now();
        rafId = window.requestAnimationFrame(tick);
      }
    };
    ensureLocalLoopRef.current = ensureLoop;

    const onScroll = (ev?: Event) => {
      let horizScroller: HTMLElement | undefined;

      if (ev && ev.target && ev.target !== document && ev.target !== window) {
        const scroller = ev.target as HTMLElement;
        const isHorizContainer =
          typeof scroller.scrollWidth === "number" &&
          scroller.scrollWidth > scroller.clientWidth + 12;

        if (isHorizContainer) {
          horizScroller = scroller;
          const prevLeft = lastScrollLeftMap.get(scroller) ?? scroller.scrollLeft;
          const dx = scroller.scrollLeft - prevLeft;
          lastScrollLeftMap.set(scroller, scroller.scrollLeft);

          perchTarget = null;
          perchSettled = false;
          const vw = window.innerWidth;
          const baseStartX =
            cur.x > 30 && cur.x < vw - 30 ? cur.x : vw * 0.5;
          const stepX = Math.max(-26, Math.min(26, dx * 0.55));
          horizFlight = {
            scroller,
            targetX: Math.max(36, Math.min(vw - 36, baseStartX + stepX)),
            tilt: dx !== 0 ? Math.max(-26, Math.min(26, -dx * 0.85)) : cur.rot,
            until: performance.now() + 520,
          };
        } else if (perchTarget) {
          if (scroller.contains(perchTarget.el)) {
            perchTarget = null;
            perchSettled = false;
          }
        } else if (currentInFlightZone) {
          cur.rot += 3;
        }
      } else {
        horizFlight = null;
        if (perchTarget) {
          perchTarget = null;
          perchSettled = false;
        }
      }

      if (idleTimer) window.clearTimeout(idleTimer);
      idleTimer = window.setTimeout(() => pickNearestPoster(horizScroller), 420);
      ensureLoop();
    };

    const onLayout = () => {
      ensureLoop();
    };

    onLayout();
    const t1 = window.setTimeout(onLayout, 200);
    const t2 = window.setTimeout(onLayout, 1150);

    const heroParent = findAnchorElement(
      localCharacter,
      "hero",
      heroAnchorRef,
      footerAnchorRef
    )?.parentElement;
    heroParent?.addEventListener("animationend", onLayout);

    const heartbeatId = roomId
      ? window.setInterval(() => {
          const target = getRouteTarget(performance.now());
          if (target) emitPose(target, performance.now(), true);
        }, 1200)
      : 0;

    forceEmitPoseRef.current = () => {
      const target = getRouteTarget(performance.now());
      if (target) emitPose(target, performance.now(), true);
    };

    document.addEventListener("scroll", onScroll, { passive: true, capture: true });
    window.addEventListener("resize", onLayout, { passive: true });
    window.visualViewport?.addEventListener("resize", onLayout, { passive: true });
    window.visualViewport?.addEventListener("scroll", onScroll, { passive: true });

    let ro: ResizeObserver | null = null;
    if (typeof ResizeObserver !== "undefined") {
      ro = new ResizeObserver(onLayout);
      ro.observe(document.body);
    }

    return () => {
      forceEmitPoseRef.current = null;
      heroParent?.removeEventListener("animationend", onLayout);
      document.removeEventListener("scroll", onScroll, { capture: true });
      window.removeEventListener("resize", onLayout);
      window.visualViewport?.removeEventListener("resize", onLayout);
      window.visualViewport?.removeEventListener("scroll", onScroll);
      ro?.disconnect();
      if (heartbeatId) window.clearInterval(heartbeatId);
      if (idleTimer) window.clearTimeout(idleTimer);
      if (longPressTimerRef.current) window.clearTimeout(longPressTimerRef.current);
      window.clearTimeout(t1);
      window.clearTimeout(t2);
      if (rafId) window.cancelAnimationFrame(rafId);
      ensureLocalLoopRef.current = null;
    };
  }, [active, heroAnchorRef, footerAnchorRef, localCharacter, roomId]);

  // Partner's live paired mascot animation loop (e.g. girl's butterfly on boy's phone, boy's bat on girl's phone)
  useEffect(() => {
    if (!active || !roomId || !partnerCharacter) {
      partnerPoseRef.current = null;
      return;
    }

    const pEl = partnerBowRef.current;
    if (!pEl) return;

    const prefersReduced =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    let rafId = 0;
    let lastTime = performance.now();
    let initialized = false;
    let lastScrollY = typeof window !== "undefined" ? window.scrollY || 0 : 0;
    const restRot = partnerCharacter === "poriki" ? -18 : 18;
    const cur = { x: 0, y: 0, rot: restRot, scale: 1 };

    let cachedLookupKey = "";
    let cachedCardEl: HTMLElement | null = null;
    let lastLookupTs = 0;
    let prevMatchedKey = "";
    let prevMatchedTx = 0;

    const resolveCardCached = (key: string | undefined, now: number): HTMLElement | null => {
      if (!key) {
        cachedLookupKey = "";
        cachedCardEl = null;
        return null;
      }
      if (
        key === cachedLookupKey &&
        cachedCardEl &&
        document.body.contains(cachedCardEl)
      ) {
        return cachedCardEl;
      }
      if (key === cachedLookupKey && now - lastLookupTs < 380) {
        return null;
      }
      cachedLookupKey = key;
      lastLookupTs = now;
      cachedCardEl = findPosterByKey(key);
      return cachedCardEl;
    };

    const tickPartner = (now: number) => {
      rafId = 0;
      const el = partnerBowRef.current;
      if (!el) return;

      const vh = window.innerHeight;
      const vw = window.innerWidth;
      const scrollY = window.scrollY || 0;
      const docH = Math.max(vh, document.documentElement.scrollHeight);
      const pose = partnerPoseRef.current;

      // Keep partner's mascot anchored to page/document coordinates when local user scrolls
      if (initialized) {
        const dScroll = scrollY - lastScrollY;
        if (dScroll !== 0) {
          cur.y -= dScroll;
        }
      }
      lastScrollY = scrollY;

      const currentPath =
        pageKeyRef.current ||
        (typeof window !== "undefined" ? window.location.pathname : "/");
      if (!pose || !pose.routePath || pose.routePath !== currentPath) {
        initialized = false;
        el.style.opacity = "0";
        partnerScreenRef.current = {
          x: 0,
          y: 0,
          visible: false,
          isPerched: false,
        };
        return;
      }

      const heroEl = findAnchorElement(
        partnerCharacter,
        "hero",
        heroAnchorRef,
        footerAnchorRef
      );
      const footerEl = findAnchorElement(
        partnerCharacter,
        "footer",
        heroAnchorRef,
        footerAnchorRef
      );
      const heroRect = heroEl?.getBoundingClientRect();
      const baseScale = heroRect && heroRect.width > 0 ? Math.max(0.78, heroRect.width / 26) : 1;

      let tx = vw * 0.5;
      let ty = vh * 0.3;
      let trot = restRot;
      let tscale = baseScale;
      let stateClass: "rest" | "flying" | "perched" = "rest";
      let hasTarget = true;
      let horizOffscreen = false;

      if (!pose || pose.mode !== "perched") {
        prevMatchedKey = "";
      }

      if (!pose || pose.mode === "hero") {
        // Stay anchored at the Hero P/M letter — scrolls off-screen naturally when you scroll away
        if (heroRect && heroRect.width > 0) {
          tx = heroRect.left + heroRect.width / 2;
          ty = heroRect.top + heroRect.height / 2;
          trot = restRot;
          tscale = baseScale;
          stateClass = "rest";
        } else {
          hasTarget = false;
        }
      } else if (pose.mode === "footer") {
        // Stay anchored at the Footer P/M letter at the bottom of the page
        const footerRect = footerEl?.getBoundingClientRect();
        if (footerRect && footerRect.width > 0) {
          tx = footerRect.left + footerRect.width / 2;
          ty = footerRect.top + footerRect.height / 2;
          trot = restRot;
          tscale = Math.max(1.25, footerRect.width / 26);
          stateClass = "rest";
        } else {
          ty = pose.docPct * docH - scrollY;
          tx = pose.xPct * vw;
          trot = restRot;
          tscale = baseScale * (pose.scale || 1);
          stateClass = "rest";
        }
      } else if (pose.mode === "perched") {
        // Locate exact movie poster (section|movie:id) anywhere on the page
        const card = resolveCardCached(pose.perchKey, now);
        const matchedRect = card ? card.getBoundingClientRect() : null;
        if (matchedRect && matchedRect.width > 20) {
          if (matchedRect.right < 8 || matchedRect.left > vw - 8) {
            // Card scrolled completely off-row horizontally — hide cleanly
            horizOffscreen = true;
            prevMatchedKey = "";
          } else {
            const myPerch = myPerchRef.current;
            let useLeft =
              typeof pose.perchUseLeft === "boolean"
                ? pose.perchUseLeft
                : matchedRect.right > vw - 28;
            // If sitting on the exact same poster as local user, take opposite corner
            if (myPerch && myPerch.key === (pose.perchKey || "")) {
              useLeft = !myPerch.useLeft;
            }
            // Prevent hanging half-clipped outside viewport edge margins
            if (matchedRect.left < 28) useLeft = false;
            else if (matchedRect.right > vw - 28) useLeft = true;

            const rawX = useLeft ? matchedRect.left + 12 : matchedRect.right - 12;
            tx = Math.max(22, Math.min(vw - 22, rawX));
            ty = matchedRect.top + 4;
            trot = useLeft ? -20 : 20;
            tscale = baseScale * 0.96;

            if (initialized && prevMatchedKey === (pose.perchKey || "")) {
              const dxTx = tx - prevMatchedTx;
              if (Math.abs(dxTx) > 0.2 && Math.abs(dxTx) < 220) {
                cur.x += dxTx;
              }
            }
            prevMatchedKey = pose.perchKey || "";
            prevMatchedTx = tx;
          }
        } else {
          prevMatchedKey = "";
          tx = pose.xPct * vw;
          ty = pose.docPct * docH - scrollY;
          trot = pose.rot;
          tscale = baseScale * (pose.scale || 0.96);
        }
        stateClass = "perched";
      } else {
        // Flying through the page — anchor to nearest movie section across differing screen heights
        const nearCard = resolveCardCached(pose.nearKey, now);
        const nearRect = nearCard ? nearCard.getBoundingClientRect() : null;
        if (nearRect && nearRect.height > 20 && typeof pose.nearRelY === "number") {
          ty = nearRect.top + pose.nearRelY * nearRect.height + Math.cos(now * 0.0065) * 4;
        } else {
          ty = pose.docPct * docH - scrollY + Math.cos(now * 0.0065) * 4;
        }
        tx = pose.xPct * vw + Math.sin(now * 0.005) * 4;
        trot = pose.rot;
        tscale = baseScale * (pose.scale || 1.2);
        stateClass = "flying";
      }

      if (!hasTarget) {
        el.style.opacity = "0";
        return;
      }

      if (prefersReduced || !initialized) {
        cur.x = tx;
        cur.y = ty;
        cur.rot = trot;
        cur.scale = tscale;
        initialized = true;
        lastTime = now;
      } else {
        const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
        lastTime = now;
        const speed = stateClass === "perched" ? 6.5 : 9.5;
        const alpha = 1 - Math.exp(-dt * speed);
        cur.x = lerp(cur.x, tx, alpha);
        cur.y = lerp(cur.y, ty, alpha);
        cur.rot = lerp(cur.rot, trot, alpha);
        cur.scale = lerp(cur.scale, tscale, alpha);
      }

      const act = interactionRef.current;
      let activeDance: ReturnType<typeof computeInteractionDelta> | null = null;
      let swoopAlpha = 0;
      if (act && partnerCharacter) {
        const elapsed = now - act.start;
        if (elapsed >= 0 && elapsed < act.duration) {
          const p = elapsed / act.duration;
          activeDance = computeInteractionDelta(act.action, partnerCharacter, p);
          if (act.manual) {
            swoopAlpha = Math.sin(p * Math.PI);
          }
        } else if (elapsed >= act.duration) {
          interactionRef.current = null;
        }
      }

      const offscreen = !activeDance && (horizOffscreen || cur.y < -90 || cur.y > vh + 90);
      const dist = Math.hypot(tx - cur.x, ty - cur.y);

      partnerScreenRef.current = {
        x: cur.x,
        y: cur.y,
        visible: !offscreen && hasTarget,
        isPerched: stateClass !== "flying" && dist <= 6,
      };

      // Natural organic proximity interaction when Bat & Butterfly land near each other
      if (
        !act &&
        isHost &&
        partnerScreenRef.current.visible &&
        localScreenRef.current.visible &&
        partnerScreenRef.current.isPerched &&
        localScreenRef.current.isPerched &&
        now - lastAutoInteractRef.current > 15000
      ) {
        const gap = Math.hypot(
          localScreenRef.current.x - cur.x,
          localScreenRef.current.y - cur.y
        );
        if (gap < 105) {
          lastAutoInteractRef.current = now;
          const seq: MascotActionType[] = ["fight", "impress", "cuddle"];
          const chosen = seq[autoCycleIdxRef.current % seq.length];
          autoCycleIdxRef.current += 1;
          sendActionFnRef.current(chosen);
        }
      }

      el.classList.remove("is-flying", "is-perched", "is-wafting", "is-shy");
      if (activeDance) {
        el.classList.add(`is-${activeDance.anim}`);
      } else if (stateClass === "flying" || dist > 6) {
        el.classList.add("is-flying");
      } else if (stateClass === "perched") {
        el.classList.add("is-perched");
      }

      const baseX = swoopAlpha > 0 && act ? lerp(cur.x, act.meetX, swoopAlpha) : cur.x;
      const baseY = swoopAlpha > 0 && act ? lerp(cur.y, act.meetY, swoopAlpha) : cur.y;
      const renderX = baseX + (activeDance?.dx || 0);
      const renderY = baseY + (activeDance?.dy || 0);
      const renderRot = cur.rot + (activeDance?.rot || 0);
      const renderScaleX = cur.scale * (activeDance?.scaleXMult || 1);
      const renderScaleY = cur.scale * (activeDance?.scaleYMult || 1);

      el.style.opacity = offscreen ? "0" : "1";
      el.style.transform = `translate3d(${renderX.toFixed(1)}px, ${renderY.toFixed(
        1
      )}px, 0) translate(-50%, -50%) rotate(${renderRot.toFixed(
        2
      )}deg) scale(${renderScaleX.toFixed(3)}, ${renderScaleY.toFixed(3)})`;

      // Only keep running 60fps while actively flying, dancing, or easing cleanly to target
      if (activeDance || stateClass === "flying" || dist > 0.8) {
        rafId = window.requestAnimationFrame(tickPartner);
      }
    };

    const ensurePartnerLoop = () => {
      if (!rafId) {
        lastTime = performance.now();
        rafId = window.requestAnimationFrame(tickPartner);
      }
    };
    ensurePartnerLoopRef.current = ensurePartnerLoop;

    const unsubscribe = subscribePartnerMascot((pose) => {
      partnerPoseRef.current = pose;
      ensurePartnerLoop();
    });

    ensurePartnerLoop();
    const tInit = window.setTimeout(ensurePartnerLoop, 220);

    document.addEventListener("scroll", ensurePartnerLoop, { passive: true, capture: true });
    window.addEventListener("resize", ensurePartnerLoop, { passive: true });
    window.visualViewport?.addEventListener("resize", ensurePartnerLoop, { passive: true });

    let ro: ResizeObserver | null = null;
    if (typeof ResizeObserver !== "undefined") {
      ro = new ResizeObserver(ensurePartnerLoop);
      ro.observe(document.body);
    }

    return () => {
      unsubscribe();
      document.removeEventListener("scroll", ensurePartnerLoop, { capture: true });
      window.removeEventListener("resize", ensurePartnerLoop);
      window.visualViewport?.removeEventListener("resize", ensurePartnerLoop);
      ro?.disconnect();
      window.clearTimeout(tInit);
      if (rafId) window.cancelAnimationFrame(rafId);
      ensurePartnerLoopRef.current = null;
    };
  }, [
    active,
    roomId,
    partnerCharacter,
    heroAnchorRef,
    footerAnchorRef,
    subscribePartnerMascot,
  ]);

  if (!active) return null;

  return (
    <>
      {/* Floating Live Reactions while browsing */}
      {roomId && floatingReactions.length > 0 && (
        <div className="fixed inset-0 z-[54] pointer-events-none overflow-hidden">
          {floatingReactions.map((r) => (
            <span
              key={r.id}
              className="float-reaction text-3xl sm:text-4xl"
              style={{ left: `${r.leftPct}%`, bottom: "14%" }}
            >
              {r.emoji}
            </span>
          ))}
        </div>
      )}

      {/* Cartoon Vector FX Particles (Starburst Clash, Swirl Ribbons, Twinkles, Hearts) */}
      {sparks.map((s) => (
        <span
          key={s.id}
          className="mascot-spark"
          style={{ left: `${s.x}px`, top: `${s.y}px` }}
        >
          <CartoonFxSvg kind={s.kind} />
        </span>
      ))}

      {/* Partner's Paired Live Mascot (Girl sees Boy's Bat live; Boy sees Girl's Butterfly live) */}
      {roomId && partnerCharacter && (
        <div
          ref={partnerBowRef}
          aria-hidden="true"
          className="fixed top-0 left-0 z-[54] pointer-events-none select-none opacity-0 w-12 h-10 flex items-center justify-center"
          style={{ willChange: "transform" }}
        >
          <div className="relative flex items-center justify-center">
            {partnerSpeaking && (
              <span className="absolute inset-[-7px] rounded-full border-2 border-[#ff4d7c] animate-ping opacity-75 pointer-events-none" />
            )}
            {partnerCharacter === "poriki" ? (
              <PorikiBatSvg mood={activeMood} />
            ) : (
              <PookieBowSvg mood={activeMood} />
            )}
          </div>
        </div>
      )}

      {/* Interactive Tappable (Room Details) / Long-Pressable (Round Emote + Mic Wheel) Own Mascot */}
      <div
        ref={bowRef}
        role="button"
        tabIndex={0}
        aria-label={roomId ? "Tap for Room Details, Hold for Voice & Emotes" : "Watch Together Menu"}
        title={
          roomId
            ? `Room ${roomId} — Tap for Room Details, Hold for Mic & Emotes`
            : "Tap to Create or Join a Watch Together Room"
        }
        onTouchStart={handleTouchStart}
        onTouchEnd={handleTouchEnd}
        onMouseDown={handleMouseDown}
        onMouseUp={handleMouseUp}
        onMouseLeave={handleMouseUp}
        onClick={handleClick}
        onContextMenu={handleContextMenu}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            openButterflyMenu();
          }
        }}
        className="fixed top-0 left-0 z-[55] pointer-events-auto cursor-pointer select-none opacity-0 w-12 h-10 flex items-center justify-center"
        style={{ willChange: "transform", touchAction: "manipulation" }}
      >
        <div className="relative flex items-center justify-center">
          {(isSpeaking || micEnabled) && (
            <span
              className={`absolute inset-[-6px] rounded-full border-2 pointer-events-none ${
                isSpeaking
                  ? "border-[#ff4d7c] animate-ping opacity-80"
                  : "border-[#ff4d7c]/50"
              }`}
            />
          )}
          {localCharacter === "poriki" ? (
            <PorikiBatSvg mood={activeMood} />
          ) : (
            <PookieBowSvg mood={activeMood} />
          )}
          {roomId && unreadCount > 0 && (
            <span className="absolute -top-1 -right-1 min-w-[14px] h-[14px] px-0.5 rounded-full border border-[#1b0a12] bg-[#ff4d7c] flex items-center justify-center text-[8px] font-mono font-bold text-[#fffafc]">
              {unreadCount > 9 ? "9+" : unreadCount}
            </span>
          )}
        </div>
      </div>

      {/* Sleek Ink-Capsule Mic Popup & Future Round Emote Wheel (Matches Top/Bottom Nav UI) */}
      {wheelOpen && roomId && (
        <div
          onClick={() => setWheelOpen(false)}
          className="fixed inset-0 z-[92] bg-[#1b0a12]/45 backdrop-blur-sm flex flex-col items-center justify-center p-4 gap-4"
        >
          {/* Center Radial Ink Capsule Dial */}
          <div
            onClick={(e) => e.stopPropagation()}
            className="ink-capsule poster-unfold relative w-[268px] h-[268px] sm:w-[292px] sm:h-[292px] rounded-full flex items-center justify-center select-none overflow-hidden"
          >
            {/* Subtle Orbital Track */}
            <div className="absolute inset-9 rounded-full border border-[#fffafc]/[0.08] pointer-events-none" />

            {/* 8 Minimal Future Emote Slots */}
            {[0, 1, 2, 3, 4, 5, 6, 7].map((idx) => {
              const angleRad = ((-90 + idx * 45) * Math.PI) / 180;
              const radius = 96;
              const xOff = Math.cos(angleRad) * radius;
              const yOff = Math.sin(angleRad) * radius;

              return (
                <button
                  key={idx}
                  type="button"
                  onClick={() => setWheelHint("Emotes coming in future updates")}
                  style={{
                    transform: `translate(${xOff.toFixed(1)}px, ${yOff.toFixed(1)}px)`,
                  }}
                  className="absolute w-10 h-10 rounded-full border border-[#fffafc]/[0.1] bg-[#fffafc]/[0.04] hover:bg-[#fffafc]/[0.1] text-[#fffafc]/35 hover:text-[#fffafc]/80 flex items-center justify-center transition-all duration-200 active:scale-90"
                  title="Future emote slot"
                  aria-label="Future emote slot"
                >
                  <Plus className="w-3.5 h-3.5" />
                </button>
              );
            })}

            {/* Center Mic On / Off Button (Matches Active Pink Capsule Pill) */}
            <button
              type="button"
              onClick={() => toggleMic()}
              className={`relative z-10 w-[92px] h-[92px] rounded-full flex flex-col items-center justify-center gap-1 transition-all duration-300 ease-[cubic-bezier(0.34,1.35,0.5,1)] active:scale-90 ${
                micEnabled
                  ? "ink-capsule-pill text-[#fffafc]"
                  : "bg-[#fffafc]/[0.06] hover:bg-[#fffafc]/[0.11] border border-[#fffafc]/16 text-[#fffafc]/70 hover:text-[#fffafc] shadow-[inset_0_1px_0_rgba(255,255,255,0.14)]"
              }`}
              aria-label={micEnabled ? "Turn Mic Off" : "Turn Mic On"}
            >
              {micEnabled && isSpeaking && (
                <span className="absolute -inset-2 rounded-full border border-[#ff4d7c]/65 animate-ping pointer-events-none" />
              )}
              {micEnabled ? (
                <Mic className="w-6 h-6" />
              ) : (
                <MicOff className="w-6 h-6 text-[#ff4d7c]" />
              )}
              <span className="font-mono text-[10px] font-bold uppercase tracking-wider leading-none">
                {micEnabled ? "Mic On" : "Mic Off"}
              </span>
            </button>
          </div>

          {/* Bottom Voice Dock Capsule (Matches Bottom Navigation Capsule) */}
          <div
            onClick={(e) => e.stopPropagation()}
            className="ink-capsule poster-unfold relative flex items-center gap-2.5 px-3.5 py-2 rounded-full max-w-[92vw] overflow-hidden"
          >
            <div className="absolute inset-x-7 top-0 h-[1px] bg-gradient-to-r from-transparent via-white/30 to-transparent pointer-events-none" />

            <span
              className={`px-2.5 py-0.5 rounded-full font-mono text-[10px] font-bold uppercase tracking-wider shrink-0 transition-all ${
                micEnabled
                  ? "ink-capsule-pill text-[#fffafc]"
                  : "bg-[#fffafc]/10 text-[#fffafc]/60"
              }`}
            >
              {micEnabled
                ? isSpeaking
                  ? "Speaking"
                  : partnerName
                  ? "Mic On"
                  : "Waiting"
                : "Mic Off"}
            </span>

            <div className="h-3.5 w-[1px] bg-[#fffafc]/15 shrink-0" />

            <div className="flex items-center gap-1.5 min-w-0 font-mono text-[11px] font-bold text-[#fffafc]/80">
              <Volume2
                className={`w-3.5 h-3.5 shrink-0 ${
                  voiceError
                    ? "text-[#ff4d7c]"
                    : partnerSpeaking
                    ? "text-[#22c55e] animate-pulse"
                    : partnerMicEnabled
                    ? "text-[#ff4d7c]"
                    : "text-[#fffafc]/45"
                }`}
              />
              <span className="truncate">
                {voiceError
                  ? voiceError
                  : wheelHint
                  ? wheelHint
                  : partnerName
                  ? partnerMicEnabled
                    ? partnerSpeaking
                      ? `${partnerName} speaking`
                      : `${partnerName} mic on`
                    : `${partnerName} muted`
                  : micEnabled
                  ? "Mic armed for partner"
                  : "Partner offline"}
              </span>
            </div>
          </div>
        </div>
      )}

      {/* Butterfly Room / Watch Together Modal (Unified Studio Sheet UI) */}
      {menuOpen && (
        <div
          onClick={() => setMenuOpen(false)}
          className="fixed inset-0 z-[90] bg-[#1b0a12]/50 backdrop-blur-sm flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="poster-unfold w-full max-w-sm rounded-3xl bg-[#fffafc] border border-[#1b0a12]/12 shadow-[0_28px_70px_rgba(27,10,18,0.32)] p-6 space-y-4 relative max-h-[88vh] flex flex-col"
          >
            <button
              type="button"
              onClick={() => setMenuOpen(false)}
              className="absolute top-4 right-4 p-1.5 rounded-full text-[#1b0a12]/45 hover:text-[#1b0a12] hover:bg-[#f5eef1] transition-colors z-10"
              aria-label="Close"
            >
              <X className="w-4 h-4" />
            </button>

            {roomId ? (
              <>
                {/* Active Room Header */}
                <div className="flex flex-col items-center text-center space-y-1 pt-1 px-6">
                  <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#f5eef1] font-mono text-[11px] font-bold">
                    <span
                      className={`w-2 h-2 rounded-full ${
                        partnerName ? "bg-[#22c55e]" : "bg-[#ff4d7c] animate-pulse"
                      }`}
                    />
                    <span className="text-[#1b0a12]">{roomId}</span>
                    {isHost && <Crown className="w-3 h-3 text-[#ff4d7c]" />}
                  </div>

                  <p className="text-xs text-[#1b0a12]/60">
                    {partnerName
                      ? `Watching live with ${partnerName}`
                      : "Waiting for partner to join..."}
                  </p>
                </div>

                {/* Underline Room Panel Tabs */}
                <div className="grid grid-cols-2 border-b border-[#1b0a12]/10">
                  <button
                    type="button"
                    onClick={() => setActiveRoomPanel("chat")}
                    className={`pb-2.5 text-xs font-semibold inline-flex items-center justify-center gap-1.5 relative transition-colors ${
                      activeRoomPanel === "chat"
                        ? "text-[#1b0a12]"
                        : "text-[#1b0a12]/45 hover:text-[#1b0a12]/75"
                    }`}
                  >
                    <MessageCircle className="w-3.5 h-3.5" />
                    <span>Couple Chat</span>
                    {activeRoomPanel === "chat" && (
                      <span className="absolute inset-x-4 bottom-0 h-[2px] rounded-full bg-[#ff4d7c]" />
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveRoomPanel("settings")}
                    className={`pb-2.5 text-xs font-semibold inline-flex items-center justify-center gap-1.5 relative transition-colors ${
                      activeRoomPanel === "settings"
                        ? "text-[#1b0a12]"
                        : "text-[#1b0a12]/45 hover:text-[#1b0a12]/75"
                    }`}
                  >
                    <Sliders className="w-3.5 h-3.5" />
                    <span>Room Settings</span>
                    {activeRoomPanel === "settings" && (
                      <span className="absolute inset-x-4 bottom-0 h-[2px] rounded-full bg-[#ff4d7c]" />
                    )}
                  </button>
                </div>

                {activeRoomPanel === "chat" ? (
                  <div className="flex flex-col flex-1 min-h-0 space-y-3">
                    {/* Quick Reactions */}
                    <div className="flex items-center justify-between gap-1 bg-[#f5eef1] px-2.5 py-1.5 rounded-2xl">
                      {QUICK_REACTIONS.map((emoji) => (
                        <button
                          key={emoji}
                          type="button"
                          onClick={() => sendReaction(emoji)}
                          className="text-lg hover:scale-125 active:scale-95 transition-transform px-1"
                        >
                          {emoji}
                        </button>
                      ))}
                    </div>

                    {/* Live Bat & Butterfly Play Actions */}
                    <div className="grid grid-cols-3 gap-1.5">
                      {(
                        [
                          { id: "impress", Icon: Sparkles, label: "Impress" },
                          { id: "fight", Icon: Zap, label: "Fight Spot" },
                          { id: "cuddle", Icon: Heart, label: "Cuddle" },
                        ] as const
                      ).map(({ id, Icon, label }) => (
                        <button
                          key={id}
                          type="button"
                          onClick={() => {
                            sendMascotAction(id);
                            setMenuOpen(false);
                          }}
                          className="py-1.5 px-2 rounded-xl bg-[#f5eef1] hover:bg-[#ff4d7c] hover:text-[#fffafc] text-[11px] font-semibold text-[#1b0a12] inline-flex items-center justify-center gap-1 transition-colors whitespace-nowrap"
                        >
                          <Icon className="w-3 h-3 text-[#ff4d7c] group-hover:text-current" />
                          <span>{label}</span>
                        </button>
                      ))}
                    </div>

                    {/* Messages List */}
                    <div className="h-44 overflow-y-auto space-y-2 pr-1">
                      {messages.length === 0 ? (
                        <div className="h-full flex flex-col items-center justify-center text-center text-xs text-[#1b0a12]/45 px-3">
                          <Heart className="w-5 h-5 text-[#ff4d7c] mb-1.5" />
                          <p>Pick any movie on PookieM — it plays together for both of you.</p>
                        </div>
                      ) : (
                        messages.map((m) => {
                          const isMe = m.senderId === clientId;
                          if (m.senderId === "system") {
                            return (
                              <div key={m.id} className="text-center">
                                <span className="inline-block px-2.5 py-0.5 rounded-full bg-[#f5eef1] font-mono text-[10px] text-[#1b0a12]/60">
                                  {m.text}
                                </span>
                              </div>
                            );
                          }
                          return (
                            <div
                              key={m.id}
                              className={`flex flex-col ${isMe ? "items-end" : "items-start"}`}
                            >
                              <span className="text-[10px] font-medium text-[#1b0a12]/45 mb-0.5 px-1">
                                {isMe ? "You" : m.sender}
                              </span>
                              <div
                                className={`max-w-[85%] px-3 py-1.5 rounded-2xl text-xs font-medium ${
                                  isMe
                                    ? "bg-[#ff4d7c] text-[#fffafc] rounded-br-sm"
                                    : "bg-[#f5eef1] text-[#1b0a12] rounded-bl-sm"
                                }`}
                              >
                                {m.text}
                              </div>
                            </div>
                          );
                        })
                      )}
                      {partnerTyping && (
                        <p className="text-[11px] text-[#ff4d7c] italic px-1">
                          {partnerName || "Partner"} is typing...
                        </p>
                      )}
                      <div ref={chatEndRef} />
                    </div>

                    {/* Chat Input */}
                    <form onSubmit={handleSendChat} className="flex items-center gap-2">
                      <input
                        type="text"
                        value={chatInput}
                        onChange={(e) => {
                          setChatInput(e.target.value);
                          const now = Date.now();
                          if (now - lastTypingEmitRef.current > 1200) {
                            lastTypingEmitRef.current = now;
                            sendTyping(Boolean(e.target.value.trim()));
                          }
                        }}
                        placeholder="Say something cute..."
                        className="flex-1 h-10 px-3.5 rounded-xl bg-[#f5eef1] border border-transparent focus:bg-white focus:border-[#1b0a12]/30 text-xs font-medium text-[#1b0a12] focus:outline-none transition-colors"
                      />
                      <button
                        type="submit"
                        className="h-10 w-10 rounded-xl bg-[#ff4d7c] hover:bg-[#1b0a12] text-[#fffafc] flex items-center justify-center transition-colors shrink-0"
                        aria-label="Send"
                      >
                        <Send className="w-3.5 h-3.5" />
                      </button>
                    </form>
                  </div>
                ) : (
                  <div className="overflow-y-auto pr-0.5">
                    <RoomSettingsPanel compact onLeave={() => setMenuOpen(false)} />
                  </div>
                )}
              </>
            ) : (
              <WatchTogetherIdlePanel
                variant="modal"
                bowBadge={<PookieBowSvg />}
                onCreated={() => setActiveRoomPanel("settings")}
                onJoined={() => setActiveRoomPanel("chat")}
              />
            )}
          </div>
        </div>
      )}
    </>
  );
}
