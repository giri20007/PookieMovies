"use client";

import React, { useState, useEffect, useRef, useMemo, useCallback } from "react";
import { useParams, useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import {
  ArrowLeft,
  Play,
  Pause,
  Volume2,
  VolumeX,
  Sun,
  Maximize2,
  Minimize2,
  RotateCcw,
  RotateCw,
  Layers,
  Settings,
  Subtitles,
  Upload,
  Check,
  Clock,
  X,
  Lock,
  Unlock,
  Zap,
  Languages,
  PictureInPicture2,
  Tv,
  ChevronDown,
  Sliders,
  MessageCircle,
  Heart,
  Send,
} from "lucide-react";
import { MovieMetadata, StreamingQualityOption, StremioSubtitle } from "../../../types";
import { fetchMovieMetaAndStreams } from "../../../lib/api";
import { browserSupportsHevc, firstH264Index, isHevcFile } from "../../../lib/codecSupport";
import { ScrollProgressBar, ScrollReveal } from "../../../components/ScrollReveal";
import { PookieMHeader, PookieMFooter } from "../../../components/PookieMBrand";
import { ThemeToggle } from "../../../context/ThemeContext";
import { SectionHeading } from "../../../components/SectionHeading";
import { useWatchRoom } from "../../../context/RoomContext";

declare global {
  namespace JSX {
    interface IntrinsicElements {
      "movi-player": React.DetailedHTMLProps<
        React.HTMLAttributes<HTMLElement> & {
          src?: string;
          poster?: string;
          controls?: boolean | "";
          autoplay?: boolean | "";
          loop?: boolean | "";
          muted?: boolean | "";
          playsinline?: boolean | "";
          preload?: string;
          theme?: string;
          objectfit?: string;
          thumb?: boolean | "";
          style?: React.CSSProperties;
          [key: string]: any;
        },
        HTMLElement
      >;
    }
  }
}

interface TrackItem {
  id: number | string;
  label: string;
  detail?: string;
  language?: string;
  codec?: string;
  source?: "embedded" | "external" | "custom";
  url?: string;
}

const LANGUAGE_CODE_MAP: Record<string, string> = {
  en: "English",
  eng: "English",
  hi: "Hindi",
  hin: "Hindi",
  ta: "Tamil",
  tam: "Tamil",
  te: "Telugu",
  tel: "Telugu",
  ml: "Malayalam",
  mal: "Malayalam",
  kn: "Kannada",
  kan: "Kannada",
  bn: "Bengali",
  ben: "Bengali",
  mr: "Marathi",
  mar: "Marathi",
  pa: "Punjabi",
  pan: "Punjabi",
  gu: "Gujarati",
  guj: "Gujarati",
  ur: "Urdu",
  urd: "Urdu",
  ja: "Japanese",
  jpn: "Japanese",
  ko: "Korean",
  kor: "Korean",
  zh: "Chinese",
  zho: "Chinese",
  chi: "Chinese",
  cmn: "Mandarin",
  yue: "Cantonese",
  es: "Spanish",
  spa: "Spanish",
  fr: "French",
  fra: "French",
  fre: "French",
  de: "German",
  deu: "German",
  ger: "German",
  it: "Italian",
  ita: "Italian",
  pt: "Portuguese",
  por: "Portuguese",
  ru: "Russian",
  rus: "Russian",
  ar: "Arabic",
  ara: "Arabic",
  th: "Thai",
  tha: "Thai",
  id: "Indonesian",
  ind: "Indonesian",
  vi: "Vietnamese",
  vie: "Vietnamese",
  tr: "Turkish",
  tur: "Turkish",
  pl: "Polish",
  pol: "Polish",
  nl: "Dutch",
  nld: "Dutch",
  dut: "Dutch",
  sv: "Swedish",
  swe: "Swedish",
  no: "Norwegian",
  nor: "Norwegian",
  da: "Danish",
  dan: "Danish",
  fi: "Finnish",
  fin: "Finnish",
  el: "Greek",
  ell: "Greek",
  gre: "Greek",
  he: "Hebrew",
  heb: "Hebrew",
  fa: "Persian",
  fas: "Persian",
  per: "Persian",
  uk: "Ukrainian",
  ukr: "Ukrainian",
  tl: "Tagalog",
  tgl: "Tagalog",
  fil: "Filipino",
};

function resolveLanguageName(langCode?: string, metadataText?: string): string {
  const rawCode = (langCode || "").trim().toLowerCase().split(/[-_]/)[0];
  if (rawCode && rawCode !== "und" && rawCode !== "unk" && rawCode !== "zxx") {
    if (LANGUAGE_CODE_MAP[rawCode]) return LANGUAGE_CODE_MAP[rawCode];
    try {
      const display = new Intl.DisplayNames(["en"], { type: "language" }).of(rawCode);
      if (display && display.toLowerCase() !== rawCode) return display;
    } catch {}
    return rawCode.toUpperCase();
  }

  const text = (metadataText || "").trim();
  if (text) {
    for (const langName of Object.values(LANGUAGE_CODE_MAP)) {
      if (new RegExp(`\\b${langName}\\b`, "i").test(text)) {
        return langName;
      }
    }
  }

  return "";
}

function convertSrtToVtt(srtText: string): string {
  const normalized = srtText.replace(/\r\n|\r/g, "\n");
  const vttBody = normalized.replace(/(\d{2}:\d{2}:\d{2}),(\d{3})/g, "$1.$2");
  return `WEBVTT\n\n${vttBody}`;
}

function formatTime(seconds: number): string {
  if (!seconds || isNaN(seconds) || seconds < 0) return "0:00";
  const hrs = Math.floor(seconds / 3600);
  const mins = Math.floor((seconds % 3600) / 60);
  const secs = Math.floor(seconds % 60);
  if (hrs > 0) {
    return `${hrs}:${mins.toString().padStart(2, "0")}:${secs
      .toString()
      .padStart(2, "0")}`;
  }
  return `${mins}:${secs.toString().padStart(2, "0")}`;
}

function formatBytes(bytes: number): string {
  if (!bytes || bytes <= 0) return "";
  const gb = bytes / (1024 * 1024 * 1024);
  if (gb >= 1) return `${gb.toFixed(2)} GB`;
  const mb = bytes / (1024 * 1024);
  return `${mb.toFixed(0)} MB`;
}

const SPEEDS = [0.5, 0.75, 1, 1.25, 1.5, 2];
const QUICK_REACTIONS = ["❤️", "🎀", "🥹", "😂", "🍿", "🔥"];

export default function DedicatedPlayerPage() {
  const params = useParams();
  const searchParams = useSearchParams();
  const router = useRouter();

  const idStr = decodeURIComponent((params?.id as string) || "");
  const typeParam = (searchParams.get("type") as "movie" | "series") || "movie";
  const epParam = searchParams.get("ep") || undefined;
  const qIndexParam = parseInt(searchParams.get("q") || "0", 10) || 0;

  // Engine state (WASM movi-player for multi-audio/MKV/Dolby + Native fallback)
  const [playerEngine, setPlayerEngine] = useState<"wasm" | "native">("wasm");
  const [moviReady, setMoviReady] = useState(false);

  const moviRef = useRef<any>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const heroBowRef = useRef<HTMLSpanElement>(null);
  const footerBowRef = useRef<HTMLSpanElement>(null);

  const {
    roomId,
    partnerName,
    connectionStatus,
    canControl,
    messages,
    unreadCount,
    clearUnread,
    partnerTyping,
    floatingReactions,
    sendChat,
    sendTyping,
    sendReaction,
    broadcastPlayback,
    broadcastNavigate,
    subscribePlayback,
    clientId,
  } = useWatchRoom();

  const isRemoteSyncRef = useRef(false);
  const chatEndRef = useRef<HTMLDivElement>(null);
  const lastTypingEmitRef = useRef(0);
  const [chatInput, setChatInput] = useState("");

  const [movie, setMovie] = useState<MovieMetadata | null>(() => {
    if (typeof window !== "undefined" && idStr) {
      try {
        const cached = sessionStorage.getItem(`tgcloud_active_movie_${idStr}`);
        if (cached) {
          const parsed = JSON.parse(cached);
          if (parsed && parsed.cleanTitle) return parsed;
        }
      } catch {}
    }
    return null;
  });
  const [qualities, setQualities] = useState<StreamingQualityOption[]>(
    movie?.qualities || []
  );
  const [externalSubs, setExternalSubs] = useState<StremioSubtitle[]>([]);
  const [selectedIdx, setSelectedIdx] = useState<number>(qIndexParam);
  const [loading, setLoading] = useState(true);
  const [videoError, setVideoError] = useState(false);
  const [hevcWarningDismissed, setHevcWarningDismissed] = useState(false);
  const [codecNotice, setCodecNotice] = useState<string | null>(null);
  const [hasFirstFrame, setHasFirstFrame] = useState(false);
  const [logoFailed, setLogoFailed] = useState(false);

  const previewVideoRef = useRef<HTMLVideoElement>(null);
  const scrubberTrackRef = useRef<HTMLDivElement>(null);
  const lastPreviewSeekAtRef = useRef<number>(0);
  const pendingPreviewTimeRef = useRef<number | null>(null);
  const previewThrottleTimerRef = useRef<number>(0);
  const previewRequestSeqRef = useRef<number>(0);
  const previewBlobCacheRef = useRef<Map<number, string>>(new Map());
  const isScrubbingTimelineRef = useRef<boolean>(false);
  const scrubDraftTimeRef = useRef<number | null>(null);
  const [scrubDraftTime, setScrubDraftTime] = useState<number | null>(null);
  const [previewBlobUrl, setPreviewBlobUrl] = useState<string | null>(null);
  const [previewFrameReady, setPreviewFrameReady] = useState(false);
  const [previewVideoError, setPreviewVideoError] = useState(false);
  const [previewSeeking, setPreviewSeeking] = useState(false);
  const [scrubberPreview, setScrubberPreview] = useState<{
    visible: boolean;
    time: number;
    percent: number;
  }>({ visible: false, time: 0, percent: 0 });

  // Playback state
  const [isPlaying, setIsPlaying] = useState(false);
  const isPlayingRef = useRef(false);
  isPlayingRef.current = isPlaying;

  const [isBuffering, setIsBuffering] = useState(false);
  // Debounced logo visibility: tiny mid-playback stalls must not make the
  // buffering logo (and control hide/show) spawn/flicker repeatedly.
  const [bufferingLogoVisible, setBufferingLogoVisible] = useState(true);
  // Buffering = ONLY logo. Small Back stays hidden until user taps screen.
  const [showBufferingBack, setShowBufferingBack] = useState(false);
  const bufferingBackTimerRef = useRef<number>(0);
  const bufferingShownAtRef = useRef<number>(Date.now());
  const bufferingShowTimerRef = useRef<number>(0);
  const bufferingHideTimerRef = useRef<number>(0);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [bufferedPercent, setBufferedPercent] = useState(0);
  const [volume, setVolume] = useState(1);
  const [isMuted, setIsMuted] = useState(false);
  const [playbackSpeed, setPlaybackSpeed] = useState(1);
  const playbackSpeedRef = useRef(1);
  playbackSpeedRef.current = playbackSpeed;

  const [showRemainingTime, setShowRemainingTime] = useState(true);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [showControls, setShowControls] = useState(true);
  const showControlsRef = useRef(true);
  showControlsRef.current = showControls;

  // Pro controls & gesture HUDs
  const [isLocked, setIsLocked] = useState(false);
  const isLockedRef = useRef(false);
  isLockedRef.current = isLocked;
  const [showUnlockNotice, setShowUnlockNotice] = useState(false);
  const [brightness, setBrightness] = useState(1.0);
  const [aspectMode, setAspectMode] = useState<"contain" | "cover" | "fill">("contain");
  const [is2xActive, setIs2xActive] = useState(false);
  const is2xActiveRef = useRef(false);
  const [sleepTimerMinutes, setSleepTimerMinutes] = useState<number | null>(null);

  // Audio & Subtitle tracks
  const [audioTracks, setAudioTracks] = useState<TrackItem[]>([]);
  const [embeddedSubs, setEmbeddedSubs] = useState<TrackItem[]>([]);
  const [selectedAudioIdx, setSelectedAudioIdx] = useState<number>(0);
  const [selectedSubKey, setSelectedSubKey] = useState<string>("off");
  const [customSubUrl, setCustomSubUrl] = useState<string | null>(null);
  const [customSubName, setCustomSubName] = useState<string | null>(null);

  // Sheets & series episode switcher
  const [activeSheet, setActiveSheet] = useState<"audio" | "subtitles" | "settings" | "chat" | null>(null);
  const activeSheetRef = useRef(activeSheet);
  activeSheetRef.current = activeSheet;
  const [showEpisodeFiles, setShowEpisodeFiles] = useState(false);

  // Resume banner
  const [resumeTimestamp, setResumeTimestamp] = useState<number | null>(null);
  const [showResumeBanner, setShowResumeBanner] = useState(false);

  // HUD feedback overlays
  const [hudText, setHudText] = useState<string | null>(null);
  const [doubleTapRipple, setDoubleTapRipple] = useState<{
    side: "left" | "right";
    count: number;
  } | null>(null);
  const [volumeHud, setVolumeHud] = useState<{ visible: boolean; value: number }>({
    visible: false,
    value: 1,
  });
  const [brightnessHud, setBrightnessHud] = useState<{ visible: boolean; value: number }>({
    visible: false,
    value: 1,
  });
  const [scrubHud, setScrubHud] = useState<{
    visible: boolean;
    deltaSec: number;
    targetTime: number;
  }>({ visible: false, deltaSec: 0, targetTime: 0 });

  // Timers & Gesture Refs
  const controlsTimerRef = useRef<number>(0);
  const hudTimerRef = useRef<number>(0);
  const sleepTimerRef = useRef<number>(0);
  const lockNoticeTimerRef = useRef<number>(0);
  const desktopClickTimerRef = useRef<number>(0);
  const touchStartRef = useRef<{ x: number; y: number; time: number } | null>(null);
  const lastTouchTimeRef = useRef<number>(0);
  const touchStartControlsVisibleRef = useRef<boolean>(true);
  const lastTapRef = useRef<{ time: number; x: number; y: number; count: number } | null>(null);
  const tapTimerRef = useRef<number>(0);
  const longPressTimerRef = useRef<number>(0);
  const isGestureRef = useRef<"none" | "vertical_left" | "vertical_right" | "horizontal">("none");
  const startVolumeRef = useRef(1);
  const startBrightnessRef = useRef(1);
  const scrubTargetRef = useRef(0);

  // Load local movi-player WASM script when WebGL2 is supported
  useEffect(() => {
    if (typeof window === "undefined") return;
    let canWasm = false;
    try {
      canWasm = !!document.createElement("canvas").getContext("webgl2");
    } catch {
      canWasm = false;
    }

    if (!canWasm) {
      setPlayerEngine("native");
      return;
    }

    if (customElements.get("movi-player")) {
      setMoviReady(true);
      return;
    }

    const script = document.createElement("script");
    script.src = "/movi/element.global.js";
    script.async = true;
    script.onload = () => {
      if (customElements.get("movi-player")) {
        setMoviReady(true);
      } else {
        setPlayerEngine("native");
      }
    };
    script.onerror = () => {
      setPlayerEngine("native");
    };
    document.head.appendChild(script);
  }, []);

  // Reset engine choice per movie: a manual WASM/Native switch on one title
  // must not silently carry to the next title.
  useEffect(() => {
    setPlayerEngine("wasm");
    setVideoError(false);
    setHevcWarningDismissed(false);
    setCodecNotice(null);
    setIsPlaying(false);
    setCurrentTime(0);
    setDuration(0);
  }, [idStr, epParam]);

  // Load movie & stream qualities
  useEffect(() => {
    if (!idStr) return;
    let mounted = true;
    setLoading(true);
    setVideoError(false);

    fetchMovieMetaAndStreams(idStr, typeParam, epParam)
      .then((res) => {
        if (!mounted) return;
        setMovie(res.movie);
        setQualities(res.qualities || []);
        setExternalSubs(res.subtitles || []);
        const list = res.qualities || [];
        let startIdx =
          qIndexParam >= 0 && qIndexParam < list.length ? qIndexParam : 0;
        // If the chosen file is HEVC and this browser cannot play HEVC,
        // start on the first H.264 file instead of a black error screen.
        if (
          list[startIdx] &&
          isHevcFile(list[startIdx]) &&
          !browserSupportsHevc()
        ) {
          const h264Idx = firstH264Index(list);
          if (h264Idx >= 0 && h264Idx !== startIdx) {
            startIdx = h264Idx;
            setCodecNotice(
              "HEVC file may not play in this browser, so we picked an H.264 file. Use Switch File to change."
            );
          }
        }
        setSelectedIdx(startIdx);

        // Check saved watch progress
        if (res.movie) {
          try {
            const stored = JSON.parse(
              localStorage.getItem("tgstream_watch_progress") || "[]"
            );
            const saved = stored.find((s: any) => s.id === res.movie?.id);
            if (saved && saved.currentTime > 15 && saved.currentTime < (saved.duration || 0) - 30) {
              setResumeTimestamp(saved.currentTime);
              setShowResumeBanner(true);
            }
          } catch {}
        }
      })
      .finally(() => {
        if (mounted) setLoading(false);
      });

    return () => {
      mounted = false;
    };
  }, [idStr, typeParam, epParam, qIndexParam]);

  const activeQuality = qualities[selectedIdx] || qualities[0];
  const showHevcWarning =
    !hevcWarningDismissed &&
    !videoError &&
    !!activeQuality &&
    isHevcFile(activeQuality) &&
    typeof window !== "undefined" &&
    !browserSupportsHevc();
  const isSeries = (movie?.type || typeParam) === "series";

  // Whole-player pop fix: strong hysteresis so the buffering surface
  // never hides and pops back instantly. Logo shows immediately on
  // initial load / file switch, stays at least 1200ms, and hides only
  // after 800ms of stable playing with no waiting event in between.
  // Mid-playback it re-shows only on a real stall over 1200ms.
  useEffect(() => {
    const clearShow = () => {
      if (bufferingShowTimerRef.current) {
        window.clearTimeout(bufferingShowTimerRef.current);
        bufferingShowTimerRef.current = 0;
      }
    };
    const clearHide = () => {
      if (bufferingHideTimerRef.current) {
        window.clearTimeout(bufferingHideTimerRef.current);
        bufferingHideTimerRef.current = 0;
      }
    };
    if (videoError || showHevcWarning) {
      clearShow();
      clearHide();
      setBufferingLogoVisible(false);
      return;
    }
    if (!hasFirstFrame) {
      clearShow();
      clearHide();
      setBufferingLogoVisible((visible) => {
        if (!visible) bufferingShownAtRef.current = Date.now();
        return true;
      });
      return;
    }
    if (isBuffering) {
      // A waiting event cancels any pending hide: logo stays, no pop.
      clearHide();
      if (!bufferingLogoVisible && !bufferingShowTimerRef.current) {
        bufferingShowTimerRef.current = window.setTimeout(() => {
          bufferingShowTimerRef.current = 0;
          bufferingShownAtRef.current = Date.now();
          setBufferingLogoVisible(true);
        }, 1200);
      }
      return;
    }
    clearShow();
    if (bufferingLogoVisible && !bufferingHideTimerRef.current) {
      const shownFor = Date.now() - bufferingShownAtRef.current;
      const delay = Math.max(800, 1200 - shownFor);
      bufferingHideTimerRef.current = window.setTimeout(() => {
        bufferingHideTimerRef.current = 0;
        setBufferingLogoVisible(false);
      }, delay);
    }
  }, [hasFirstFrame, isBuffering, bufferingLogoVisible, videoError, showHevcWarning]);

  useEffect(
    () => () => {
      if (bufferingShowTimerRef.current)
        window.clearTimeout(bufferingShowTimerRef.current);
      if (bufferingHideTimerRef.current)
        window.clearTimeout(bufferingHideTimerRef.current);
    },
    []
  );

  // Buffering = logo only. Controls must not render until the stream is
  // actually ready (canplay/playing/first frame), and hide again on a real
  // mid-playback rebuffer. Error / HEVC warning replace the logo.
  const showBufferingLogo =
    !videoError && !showHevcWarning && bufferingLogoVisible;
  const controlsReady = !showBufferingLogo && !videoError && !showHevcWarning;

  useEffect(() => {
    if (!showBufferingLogo) setShowBufferingBack(false);
  }, [showBufferingLogo]);

  // Never trap the user on the logo: if the stream is not ready in 20s,
  // fall through to the error overlay (switch engine / switch file / back).
  useEffect(() => {
    if (loading || !activeQuality || hasFirstFrame || videoError || showHevcWarning) {
      return;
    }
    const timer = window.setTimeout(() => {
      setIsBuffering(false);
      setVideoError(true);
    }, 20000);
    return () => window.clearTimeout(timer);
  }, [
    loading,
    activeQuality?.streamUrl,
    playerEngine,
    hasFirstFrame,
    videoError,
    showHevcWarning,
  ]);

  const effectiveLogoUrl = useMemo(() => {
    if (movie?.logoUrl) return movie.logoUrl;
    const lookupId = movie?.imdbId || (/^tt\d+$/i.test(idStr) ? idStr : "");
    return lookupId
      ? `https://images.metahub.space/logo/medium/${lookupId}/img`
      : null;
  }, [movie?.logoUrl, movie?.imdbId, idStr]);

  const effectiveBackdropUrl =
    movie?.backdropUrl || movie?.posterUrl || null;

  useEffect(() => {
    setLogoFailed(false);
  }, [effectiveLogoUrl]);

  useEffect(() => {
    setHasFirstFrame(false);
    setPreviewVideoError(false);
    setPreviewFrameReady(false);
    setPreviewSeeking(false);
    setPreviewBlobUrl(null);
    pendingPreviewTimeRef.current = null;
    previewRequestSeqRef.current += 1;
    previewBlobCacheRef.current.forEach((url) => {
      try {
        URL.revokeObjectURL(url);
      } catch {}
    });
    previewBlobCacheRef.current.clear();
  }, [activeQuality?.streamUrl, playerEngine]);

  useEffect(() => {
    const cache = previewBlobCacheRef.current;
    return () => {
      cache.forEach((url) => {
        try {
          URL.revokeObjectURL(url);
        } catch {}
      });
      cache.clear();
    };
  }, []);

  const updateScrubberPreviewFromClientX = useCallback(
    (clientX: number, overrideTime?: number) => {
      const el = scrubberTrackRef.current;
      if (!el || !duration || duration <= 0) return;
      const rect = el.getBoundingClientRect();
      if (rect.width <= 0) return;
      const ratio = Math.max(0, Math.min(1, (clientX - rect.left) / rect.width));
      const t = typeof overrideTime === "number" ? overrideTime : ratio * duration;
      setScrubberPreview({
        visible: true,
        time: t,
        percent: ratio * 100,
      });
    },
    [duration]
  );

  const activePreviewTime = scrubHud.visible
    ? scrubHud.targetTime
    : scrubberPreview.visible
    ? scrubberPreview.time
    : null;

  useEffect(() => {
    if (activePreviewTime === null || !hasFirstFrame) {
      return;
    }

    const performPreviewCapture = async (targetSec: number) => {
      const clamped = Math.max(0, Math.min(duration || targetSec, targetSec));

      // WASM engine: decode keyframe directly with MoviPlayer (works on MKV, HEVC & MP4)
      if (playerEngine === "wasm") {
        const moviPlayer = moviRef.current?.player;
        if (!moviPlayer?.getPreviewFrame) return;

        const bucket = Math.round(clamped / 2) * 2;
        const cached = previewBlobCacheRef.current.get(bucket);
        if (cached) {
          setPreviewBlobUrl(cached);
          setPreviewSeeking(false);
          return;
        }

        const seq = ++previewRequestSeqRef.current;
        setPreviewSeeking(true);
        try {
          moviPlayer.setPreviewsEnabled?.(true);
          const blob: Blob | null = await moviPlayer.getPreviewFrame(clamped, false, true);
          if (seq !== previewRequestSeqRef.current) return;
          if (blob) {
            const objUrl = URL.createObjectURL(blob);
            if (previewBlobCacheRef.current.size >= 40) {
              const oldestKey = previewBlobCacheRef.current.keys().next().value;
              if (oldestKey !== undefined) {
                const oldUrl = previewBlobCacheRef.current.get(oldestKey);
                if (oldUrl) URL.revokeObjectURL(oldUrl);
                previewBlobCacheRef.current.delete(oldestKey);
              }
            }
            previewBlobCacheRef.current.set(bucket, objUrl);
            setPreviewBlobUrl(objUrl);
          }
        } catch {
        } finally {
          if (seq === previewRequestSeqRef.current) {
            setPreviewSeeking(false);
          }
        }
        return;
      }

      // Native engine: seek dedicated preview <video> quietly without blocking main stream
      const pv = previewVideoRef.current;
      if (!pv || previewVideoError) return;
      if (pv.readyState < 1) {
        pendingPreviewTimeRef.current = clamped;
        return;
      }
      if (Math.abs((pv.currentTime || 0) - clamped) < 0.65) return;
      lastPreviewSeekAtRef.current = Date.now();
      setPreviewSeeking(true);
      try {
        pv.currentTime = clamped;
      } catch {}
    };

    const elapsed = Date.now() - lastPreviewSeekAtRef.current;
    if (previewThrottleTimerRef.current) {
      window.clearTimeout(previewThrottleTimerRef.current);
      previewThrottleTimerRef.current = 0;
    }

    if (playerEngine === "native" && elapsed >= 140 && !previewVideoRef.current?.seeking) {
      performPreviewCapture(activePreviewTime);
    } else {
      previewThrottleTimerRef.current = window.setTimeout(() => {
        previewThrottleTimerRef.current = 0;
        performPreviewCapture(activePreviewTime);
      }, 120);
    }

    return () => {
      if (previewThrottleTimerRef.current) {
        window.clearTimeout(previewThrottleTimerRef.current);
        previewThrottleTimerRef.current = 0;
      }
    };
  }, [activePreviewTime, duration, playerEngine, previewVideoError, hasFirstFrame]);

  const getMedia = useCallback(() => {
    if (playerEngine === "wasm" && moviReady && moviRef.current) {
      return moviRef.current;
    }
    return videoRef.current;
  }, [playerEngine, moviReady]);

  const triggerHud = useCallback((text: string) => {
    setHudText(text);
    if (hudTimerRef.current) window.clearTimeout(hudTimerRef.current);
    hudTimerRef.current = window.setTimeout(() => setHudText(null), 1500);
  }, []);

  const resetControlsTimeout = useCallback(() => {
    setShowControls(true);
    if (controlsTimerRef.current) window.clearTimeout(controlsTimerRef.current);
    controlsTimerRef.current = window.setTimeout(() => {
      if (isPlayingRef.current && activeSheetRef.current === null) {
        setShowControls(false);
      }
    }, 4500);
  }, []);

  const commitTimelineScrub = useCallback(() => {
    const finalTime = scrubDraftTimeRef.current;
    isScrubbingTimelineRef.current = false;
    scrubDraftTimeRef.current = null;
    setScrubDraftTime(null);
    setScrubberPreview((p) => (p.visible ? { ...p, visible: false } : p));
    if (finalTime === null) return;

    if (roomId && !canControl) {
      triggerHud("Only host controls playback");
    } else {
      const m = getMedia();
      if (m) m.currentTime = finalTime;
      setCurrentTime(finalTime);
      if (roomId && canControl && !isRemoteSyncRef.current) {
        broadcastPlayback({ isPlaying: !m?.paused, currentTime: finalTime });
      }
    }
    resetControlsTimeout();
  }, [roomId, canControl, triggerHud, getMedia, broadcastPlayback, resetControlsTimeout]);

  useEffect(() => {
    if (scrubDraftTime === null) return;
    const onGlobalRelease = () => commitTimelineScrub();
    window.addEventListener("pointerup", onGlobalRelease);
    window.addEventListener("mouseup", onGlobalRelease);
    window.addEventListener("touchend", onGlobalRelease);
    return () => {
      window.removeEventListener("pointerup", onGlobalRelease);
      window.removeEventListener("mouseup", onGlobalRelease);
      window.removeEventListener("touchend", onGlobalRelease);
    };
  }, [scrubDraftTime, commitTimelineScrub]);

  // Keep controls visible while any sheet is open
  useEffect(() => {
    if (activeSheet !== null) {
      setShowControls(true);
      if (controlsTimerRef.current) window.clearTimeout(controlsTimerRef.current);
      if (activeSheet === "chat") {
        clearUnread();
        chatEndRef.current?.scrollIntoView({ behavior: "smooth" });
      }
    } else {
      resetControlsTimeout();
    }
  }, [activeSheet, resetControlsTimeout, clearUnread]);

  useEffect(() => {
    if (activeSheet === "chat") {
      clearUnread();
      chatEndRef.current?.scrollIntoView({ behavior: "smooth" });
    }
  }, [messages.length, activeSheet, clearUnread]);

  // Couples Watch Together live playback sync listener
  useEffect(() => {
    if (!roomId) return;
    return subscribePlayback((pb) => {
      if (pb.senderId === clientId) return;
      const m = getMedia();
      if (!m) return;
      isRemoteSyncRef.current = true;
      const cur = m.currentTime || 0;
      if (Math.abs(cur - pb.currentTime) > 1.3) {
        m.currentTime = pb.currentTime;
        setCurrentTime(pb.currentTime);
      }
      if (pb.isPlaying && m.paused) {
        m.play().catch(() => {});
        triggerHud(`${partnerName || "Partner"} pressed Play`);
      } else if (!pb.isPlaying && !m.paused) {
        m.pause();
        triggerHud(`${partnerName || "Partner"} paused`);
      } else if (Math.abs(cur - pb.currentTime) > 1.3) {
        triggerHud(`${partnerName || "Partner"} seeked to ${formatTime(pb.currentTime)}`);
      }
      window.setTimeout(() => {
        isRemoteSyncRef.current = false;
      }, 350);
    });
  }, [roomId, clientId, partnerName, subscribePlayback, getMedia, triggerHud]);

  const cancel2xSpeed = useCallback(() => {
    if (longPressTimerRef.current) {
      window.clearTimeout(longPressTimerRef.current);
      longPressTimerRef.current = 0;
    }
    if (is2xActiveRef.current) {
      is2xActiveRef.current = false;
      setIs2xActive(false);
      const m = getMedia();
      if (m) m.playbackRate = playbackSpeedRef.current;
    }
  }, [getMedia]);

  useEffect(() => {
    return () => {
      if (controlsTimerRef.current) window.clearTimeout(controlsTimerRef.current);
      if (hudTimerRef.current) window.clearTimeout(hudTimerRef.current);
      if (sleepTimerRef.current) window.clearTimeout(sleepTimerRef.current);
      if (lockNoticeTimerRef.current) window.clearTimeout(lockNoticeTimerRef.current);
      if (desktopClickTimerRef.current) window.clearTimeout(desktopClickTimerRef.current);
      if (tapTimerRef.current) window.clearTimeout(tapTimerRef.current);
      if (longPressTimerRef.current) window.clearTimeout(longPressTimerRef.current);
    };
  }, []);

  const lastWatchTickWallRef = useRef<number>(0);

  // Save Continue Watching progress & accumulate watched time
  const saveProgress = useCallback(
    (time: number, dur: number) => {
      if (!movie || time < 10 || !dur) return;
      const now = Date.now();
      if (lastWatchTickWallRef.current > 0) {
        const elapsedSec = Math.round((now - lastWatchTickWallRef.current) / 1000);
        if (elapsedSec >= 20) {
          const delta = Math.min(45, elapsedSec);
          lastWatchTickWallRef.current = now;
          try {
            const prevLocal = Number(localStorage.getItem("pookiem_watch_seconds") || "0");
            localStorage.setItem("pookiem_watch_seconds", String(prevLocal + delta));
          } catch {}
          fetch("/api/profile", {
            method: "PATCH",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ addWatchSeconds: delta }),
          }).catch(() => {});
        }
      } else {
        lastWatchTickWallRef.current = now;
      }

      try {
        const stored = JSON.parse(
          localStorage.getItem("tgstream_watch_progress") || "[]"
        );
        const filtered = stored.filter((i: any) => i.id !== movie.id);
        const progressPercent = Math.round((time / dur) * 100);
        filtered.unshift({
          id: movie.id,
          cleanTitle: movie.cleanTitle,
          year: movie.year,
          posterUrl: movie.posterUrl,
          backdropUrl: movie.backdropUrl,
          currentTime: time,
          duration: dur,
          progressPercent,
          resolutionBadge: activeQuality?.qualityBadge || "HD",
          updatedAt: Date.now(),
        });
        localStorage.setItem(
          "tgstream_watch_progress",
          JSON.stringify(filtered.slice(0, 25))
        );
      } catch {}
    },
    [movie, activeQuality]
  );

  // Wire WASM movi-player events + track discovery
  useEffect(() => {
    if (playerEngine !== "wasm" || !moviReady) return;
    const movi = moviRef.current;
    if (!movi) return;

    const parseMoviTracks = (e?: any) => {
      try {
        const rawAudio =
          (movi.player?.getAudioTracks?.()?.length ? movi.player.getAudioTracks() : null) ||
          (movi.audioTracks?.length ? Array.from(movi.audioTracks) : null) ||
          e?.detail?.audio ||
          [];
        const rawSubs =
          (movi.player?.getSubtitleTracks?.()?.length ? movi.player.getSubtitleTracks() : null) ||
          (movi.subtitleTracks?.length ? Array.from(movi.subtitleTracks) : null) ||
          e?.detail?.subtitle ||
          [];

        if (rawAudio.length > 0) {
          setAudioTracks(
            rawAudio.map((t: any, idx: number) => {
              const rawMeta = String(t.title || t.name || t.label || "").trim();
              const rawLang = String(t.language || t.lang || "").trim();
              const langName = resolveLanguageName(rawLang, rawMeta);
              const primaryLabel = langName || rawMeta || `Track ${idx + 1}`;
              const extraDetail =
                rawMeta && langName && rawMeta.toLowerCase() !== langName.toLowerCase()
                  ? rawMeta
                  : "";
              return {
                id: typeof t.id !== "undefined" ? t.id : idx,
                label: primaryLabel,
                detail: extraDetail,
                language: langName || rawLang,
                codec: t.codec ? String(t.codec).toUpperCase() : "",
                source: "embedded",
              };
            })
          );
        }

        if (rawSubs.length > 0) {
          setEmbeddedSubs(
            rawSubs.map((s: any, idx: number) => {
              const rawMeta = String(s.title || s.name || s.label || "").trim();
              const rawLang = String(s.language || s.lang || "").trim();
              const langName = resolveLanguageName(rawLang, rawMeta);
              return {
                id: typeof s.id !== "undefined" ? s.id : idx,
                label: langName || rawMeta || `Subtitle ${idx + 1}`,
                detail:
                  rawMeta && langName && rawMeta.toLowerCase() !== langName.toLowerCase()
                    ? rawMeta
                    : "",
                language: langName || rawLang,
                codec: s.codec ? String(s.codec).toUpperCase() : "",
                source: "embedded",
              };
            })
          );
        }
      } catch {}
    };

    const onTimeUpdate = () => {
      const cur = movi.currentTime || 0;
      const dur = movi.duration || 0;
      setCurrentTime(cur);
      if (cur > 0) setHasFirstFrame(true);
      if (dur > 0 && !isNaN(dur)) setDuration(dur);

      if (movi.buffered && movi.buffered.length > 0 && dur > 0) {
        const end = movi.buffered.end(movi.buffered.length - 1);
        setBufferedPercent(Math.min(100, Math.round((end / dur) * 100)));
      }
      if (movie && cur > 15 && dur > 0 && Math.floor(cur) % 5 === 0) {
        saveProgress(cur, dur);
      }
    };

    const onPlay = () => {
      const wasPaused = !isPlayingRef.current;
      setIsPlaying(true);
      setIsBuffering(false);
      if (wasPaused && !isLockedRef.current) {
        resetControlsTimeout();
      }
    };

    const onPlaying = () => {
      setIsPlaying(true);
      setIsBuffering(false);
      setHasFirstFrame(true);
      if (!isLockedRef.current) resetControlsTimeout();
    };

    const onPause = () => {
      lastWatchTickWallRef.current = 0;
      setIsPlaying(false);
      setIsBuffering(false);
      if (!isLockedRef.current) {
        setShowControls(true);
      }
    };

    const onWaiting = () => setIsBuffering(true);
    const onCanPlay = () => {
      setIsBuffering(false);
      setHasFirstFrame(true);
      try {
        if (!isMuted) {
          movi.muted = false;
          if (typeof movi.volume === "number" && movi.volume === 0) movi.volume = 1;
        }
      } catch {}
      try {
        movi.player?.setPreviewsEnabled?.(true);
      } catch {}
      parseMoviTracks();
    };
    const onError = () => {
      // Auto fallback to native <video> if WASM hits an issue
      setPlayerEngine("native");
    };

    movi.addEventListener("timeupdate", onTimeUpdate);
    movi.addEventListener("play", onPlay);
    movi.addEventListener("playing", onPlaying);
    movi.addEventListener("pause", onPause);
    movi.addEventListener("waiting", onWaiting);
    movi.addEventListener("canplay", onCanPlay);
    movi.addEventListener("trackschange", parseMoviTracks);
    movi.addEventListener("error", onError);

    return () => {
      movi.removeEventListener("timeupdate", onTimeUpdate);
      movi.removeEventListener("play", onPlay);
      movi.removeEventListener("playing", onPlaying);
      movi.removeEventListener("pause", onPause);
      movi.removeEventListener("waiting", onWaiting);
      movi.removeEventListener("canplay", onCanPlay);
      movi.removeEventListener("trackschange", parseMoviTracks);
      movi.removeEventListener("error", onError);
    };
  }, [playerEngine, moviReady, movie, saveProgress, resetControlsTimeout, isMuted]);

  // Playback actions
  const togglePlay = useCallback(() => {
    if (roomId && !canControl) {
      triggerHud("Only host controls playback");
      resetControlsTimeout();
      return;
    }
    const m = getMedia();
    if (!m) return;
    const willPlay = Boolean(m.paused);
    if (willPlay) {
      m.play().catch(() => {});
    } else {
      m.pause();
    }
    if (roomId && canControl && !isRemoteSyncRef.current) {
      broadcastPlayback({ isPlaying: willPlay, currentTime: m.currentTime || 0 });
    }
    resetControlsTimeout();
  }, [roomId, canControl, triggerHud, broadcastPlayback, getMedia, resetControlsTimeout]);

  const seekBy = useCallback(
    (delta: number) => {
      if (roomId && !canControl) {
        triggerHud("Only host controls playback");
        return;
      }
      const m = getMedia();
      if (!m) return;
      const dur = m.duration || duration || 0;
      const next = Math.max(0, Math.min(dur, (m.currentTime || 0) + delta));
      m.currentTime = next;
      setCurrentTime(next);
      if (roomId && canControl && !isRemoteSyncRef.current) {
        broadcastPlayback({ isPlaying: !m.paused, currentTime: next });
      }
      // Keep controls open only if they were already visible (never pop icons up on double-tap seek)
      if (showControlsRef.current) {
        resetControlsTimeout();
      }
    },
    [roomId, canControl, triggerHud, broadcastPlayback, getMedia, duration, resetControlsTimeout]
  );

  const handleVolumeChange = useCallback(
    (val: number) => {
      const clamped = Math.max(0, Math.min(1, val));
      setVolume(clamped);
      setIsMuted(clamped === 0);
      const m = getMedia();
      if (m) {
        m.volume = clamped;
        m.muted = clamped === 0;
      }
    },
    [getMedia]
  );

  const toggleMute = useCallback(() => {
    const m = getMedia();
    if (!m) return;
    const next = !isMuted;
    setIsMuted(next);
    m.muted = next;
    triggerHud(next ? "Muted" : `Volume ${Math.round(volume * 100)}%`);
    resetControlsTimeout();
  }, [getMedia, isMuted, volume, triggerHud, resetControlsTimeout]);

  const handleSpeedChange = (speed: number) => {
    setPlaybackSpeed(speed);
    playbackSpeedRef.current = speed;
    const m = getMedia();
    if (m) m.playbackRate = speed;
    triggerHud(`${speed}x Speed`);
    resetControlsTimeout();
  };

  const cycleAspectMode = () => {
    const modes: Array<"contain" | "cover" | "fill"> = ["contain", "cover", "fill"];
    const labels = {
      contain: "Fit to Screen",
      cover: "Fill (Zoom)",
      fill: "Stretch Full",
    };
    const next = modes[(modes.indexOf(aspectMode) + 1) % modes.length];
    setAspectMode(next);
    if (moviRef.current) {
      try {
        moviRef.current.setAttribute?.("objectfit", next);
        moviRef.current.restoreFit?.(next);
      } catch {}
    }
    triggerHud(labels[next]);
    resetControlsTimeout();
  };

  const toggleFullscreen = useCallback(() => {
    const container = containerRef.current;
    const media = getMedia();
    const isFs = !!(
      document.fullscreenElement ||
      (document as any).webkitFullscreenElement
    );

    if (!isFs) {
      if (container?.requestFullscreen) {
        container.requestFullscreen().catch(() => {});
      } else if ((container as any)?.webkitRequestFullscreen) {
        (container as any).webkitRequestFullscreen();
      } else if ((media as any)?.webkitEnterFullscreen) {
        (media as any).webkitEnterFullscreen();
      }
      try {
        (screen.orientation as any)?.lock?.("landscape").catch(() => {});
      } catch {}
      setIsFullscreen(true);
    } else {
      if (document.exitFullscreen) {
        document.exitFullscreen().catch(() => {});
      } else if ((document as any).webkitExitFullscreen) {
        (document as any).webkitExitFullscreen();
      }
      try {
        screen.orientation?.unlock?.();
      } catch {}
      setIsFullscreen(false);
    }
    resetControlsTimeout();
  }, [getMedia, resetControlsTimeout]);

  useEffect(() => {
    const handleFsChange = () => {
      setIsFullscreen(
        !!(document.fullscreenElement || (document as any).webkitFullscreenElement)
      );
    };
    document.addEventListener("fullscreenchange", handleFsChange);
    document.addEventListener("webkitfullscreenchange", handleFsChange);
    return () => {
      document.removeEventListener("fullscreenchange", handleFsChange);
      document.removeEventListener("webkitfullscreenchange", handleFsChange);
    };
  }, []);

  const togglePiP = async () => {
    const v = videoRef.current;
    if (!v) {
      triggerHud("PiP available in Native Engine");
      return;
    }
    try {
      if (document.pictureInPictureElement) {
        await document.exitPictureInPicture();
      } else if (v.requestPictureInPicture) {
        await v.requestPictureInPicture();
      }
    } catch {}
  };

  const switchEngine = (target: "wasm" | "native") => {
    const cur = getMedia();
    const pos = cur?.currentTime || 0;
    const wasPlaying = cur ? !cur.paused : false;
    try {
      cur?.pause?.();
    } catch {}

    setHasFirstFrame(false);
    setIsBuffering(true);
    setPlayerEngine(target);
    setVideoError(false);
    triggerHud(target === "wasm" ? "WASM Multi-Track Engine" : "Native HTML5 Engine");

    window.setTimeout(() => {
      const nextMedia = target === "wasm" ? moviRef.current : videoRef.current;
      if (nextMedia) {
        try {
          nextMedia.currentTime = pos;
          if (wasPlaying) nextMedia.play().catch(() => {});
        } catch {}
      }
    }, 300);
  };

  // Switch embedded Audio Track in WASM
  const switchAudioTrack = (idx: number, label: string) => {
    setSelectedAudioIdx(idx);
    setActiveSheet(null);
    triggerHud(`Audio: ${label}`);

    if (playerEngine === "wasm" && moviRef.current) {
      try {
        const movi = moviRef.current;
        const track = audioTracks[idx];
        const targetId = track ? track.id : idx;

        if (movi.audioTracks && movi.audioTracks[idx]) {
          movi.audioTracks[idx].enabled = true;
        }
        if (typeof movi.pickAudioTrack === "function") {
          movi.pickAudioTrack(targetId);
        } else if (movi.player?.selectAudioTrack) {
          movi.player.selectAudioTrack(targetId);
        }
      } catch (err) {
        console.warn("Audio switch error:", err);
      }
    } else {
      triggerHud("Switch to WASM Engine for Multi-Audio");
    }
  };

  // Switch Embedded / External / Custom Subtitles
  const switchSubtitle = (key: string, label: string) => {
    setSelectedSubKey(key);
    setActiveSheet(null);
    triggerHud(`Subtitles: ${label}`);

    if (playerEngine === "wasm" && moviRef.current) {
      try {
        const movi = moviRef.current;
        if (key === "off") {
          if (typeof movi.pickSubtitleTrack === "function") {
            movi.pickSubtitleTrack(null);
          } else {
            movi.player?.selectSubtitleTrack?.(null);
          }
        } else if (key.startsWith("emb_")) {
          const idx = parseInt(key.replace("emb_", ""), 10);
          const sub = embeddedSubs[idx];
          const targetId = sub ? sub.id : idx;
          if (typeof movi.pickSubtitleTrack === "function") {
            movi.pickSubtitleTrack(targetId);
          } else {
            movi.player?.selectSubtitleTrack?.(targetId);
          }
        }
      } catch {}
    }
  };

  const handleSubtitleUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      const content = ev.target?.result as string;
      if (!content) return;
      const vtt = file.name.toLowerCase().endsWith(".srt")
        ? convertSrtToVtt(content)
        : content;
      const blobUrl = URL.createObjectURL(new Blob([vtt], { type: "text/vtt" }));
      setCustomSubUrl(blobUrl);
      setCustomSubName(file.name);
      setSelectedSubKey("custom");
      triggerHud(`Loaded: ${file.name}`);
      setActiveSheet(null);
    };
    reader.readAsText(file);
  };

  const setSleepTimer = (minutes: number | null) => {
    setSleepTimerMinutes(minutes);
    if (sleepTimerRef.current) window.clearTimeout(sleepTimerRef.current);
    if (minutes !== null) {
      triggerHud(`Sleep timer: ${minutes} min`);
      sleepTimerRef.current = window.setTimeout(() => {
        const m = getMedia();
        if (m) {
          m.pause();
          setIsPlaying(false);
          triggerHud("Sleep Timer: Paused");
        }
      }, minutes * 60 * 1000);
    } else {
      triggerHud("Sleep timer off");
    }
    setActiveSheet(null);
  };

  const revealLockOverlay = useCallback(() => {
    setShowUnlockNotice(true);
    if (lockNoticeTimerRef.current) window.clearTimeout(lockNoticeTimerRef.current);
    lockNoticeTimerRef.current = window.setTimeout(() => {
      setShowUnlockNotice(false);
    }, 2200);
  }, []);

  const toggleScreenLock = () => {
    const next = !isLocked;
    setIsLocked(next);
    if (next) {
      setShowControls(false);
      setActiveSheet(null);
      if (controlsTimerRef.current) window.clearTimeout(controlsTimerRef.current);
      // Show lock pill briefly so user knows it locked, then auto-hide completely
      setShowUnlockNotice(true);
      if (lockNoticeTimerRef.current) window.clearTimeout(lockNoticeTimerRef.current);
      lockNoticeTimerRef.current = window.setTimeout(() => {
        setShowUnlockNotice(false);
      }, 1400);
    } else {
      if (lockNoticeTimerRef.current) window.clearTimeout(lockNoticeTimerRef.current);
      setShowUnlockNotice(false);
      resetControlsTimeout();
      triggerHud("Unlocked");
    }
  };

  // ==========================================================
  // TOUCH GESTURES: Double-Tap Seek, 2x Hold, Brightness/Vol Swipe
  // ==========================================================
  const handleTouchStart = (e: React.TouchEvent) => {
    lastTouchTimeRef.current = Date.now();
    touchStartControlsVisibleRef.current = showControlsRef.current;

    if (
      (e.target as HTMLElement).closest(
        "button, input, select, textarea, a, [role='button'], .pookiem-sheet, .pookiem-controls"
      )
    ) {
      if (tapTimerRef.current) {
        window.clearTimeout(tapTimerRef.current);
        tapTimerRef.current = 0;
      }
      if (!isLockedRef.current) {
        resetControlsTimeout();
      }
      return;
    }

    if (isLockedRef.current) {
      revealLockOverlay();
      return;
    }

    if (e.touches.length !== 1) return;
    const touch = e.touches[0];
    const rect = containerRef.current?.getBoundingClientRect();
    if (!rect) return;

    const x = touch.clientX - rect.left;
    const y = touch.clientY - rect.top;

    touchStartRef.current = { x, y, time: Date.now() };
    const m = getMedia();
    startVolumeRef.current = m ? m.volume ?? volume : volume;
    startBrightnessRef.current = brightness;
    isGestureRef.current = "none";

    cancel2xSpeed();
    if (isPlayingRef.current) {
      longPressTimerRef.current = window.setTimeout(() => {
        const mActive = getMedia();
        if (mActive && !mActive.paused && isPlayingRef.current) {
          is2xActiveRef.current = true;
          setIs2xActive(true);
          mActive.playbackRate = 2.0;
          try {
            navigator.vibrate?.(20);
          } catch {}
        }
      }, 400);
    }
  };

  const handleTouchMove = (e: React.TouchEvent) => {
    if (isLockedRef.current || !touchStartRef.current || e.touches.length !== 1) return;
    const touch = e.touches[0];
    const rect = containerRef.current?.getBoundingClientRect();
    if (!rect) return;

    const curX = touch.clientX - rect.left;
    const curY = touch.clientY - rect.top;
    const dx = curX - touchStartRef.current.x;
    const dy = curY - touchStartRef.current.y;

    if (Math.abs(dx) > 8 || Math.abs(dy) > 8) cancel2xSpeed();

    const width = rect.width;
    const height = rect.height;

    if (isGestureRef.current === "none") {
      if (Math.abs(dy) > 16 && Math.abs(dy) > Math.abs(dx) * 1.4) {
        isGestureRef.current =
          touchStartRef.current.x < width * 0.5 ? "vertical_left" : "vertical_right";
      } else if (Math.abs(dx) > 20 && Math.abs(dx) > Math.abs(dy) * 1.4) {
        isGestureRef.current = "horizontal";
      } else {
        return;
      }
    }

    if (isGestureRef.current === "vertical_left") {
      const nextBright = Math.max(0.3, Math.min(1.5, startBrightnessRef.current - (dy / height) * 1.4));
      setBrightness(nextBright);
      setBrightnessHud({ visible: true, value: nextBright });
    } else if (isGestureRef.current === "vertical_right") {
      const nextVol = Math.max(0, Math.min(1, startVolumeRef.current - (dy / height) * 1.4));
      handleVolumeChange(nextVol);
      setVolumeHud({ visible: true, value: nextVol });
    } else if (isGestureRef.current === "horizontal") {
      const dur = duration || 100;
      const seekFactor = (dx / width) * 90;
      const target = Math.max(0, Math.min(dur, currentTime + seekFactor));
      scrubTargetRef.current = target;
      setScrubHud({ visible: true, deltaSec: Math.round(seekFactor), targetTime: target });
    }
  };

  const handleTouchEnd = (e: React.TouchEvent) => {
    cancel2xSpeed();
    setVolumeHud((p) => ({ ...p, visible: false }));
    setBrightnessHud((p) => ({ ...p, visible: false }));

    if (isGestureRef.current === "horizontal") {
      setScrubHud((p) => ({ ...p, visible: false }));
      const m = getMedia();
      if (m && scrubTargetRef.current >= 0) {
        m.currentTime = scrubTargetRef.current;
        setCurrentTime(scrubTargetRef.current);
        triggerHud(`Seek: ${formatTime(scrubTargetRef.current)}`);
      }
      isGestureRef.current = "none";
      touchStartRef.current = null;
      return;
    }

    if (isGestureRef.current !== "none") {
      isGestureRef.current = "none";
      touchStartRef.current = null;
      return;
    }

    if (isLockedRef.current) return;

    if (
      (e.target as HTMLElement).closest(
        "button, input, select, textarea, a, [role='button'], .pookiem-sheet, .pookiem-controls"
      )
    ) {
      touchStartRef.current = null;
      if (!isLockedRef.current) {
        resetControlsTimeout();
      }
      return;
    }

    if (!touchStartRef.current) return;
    const now = Date.now();
    const rect = containerRef.current?.getBoundingClientRect();
    if (!rect) return;

    const tapX = touchStartRef.current.x;
    const tapY = touchStartRef.current.y;
    const width = rect.width;
    const lastTap = lastTapRef.current;

    if (
      lastTap &&
      now - lastTap.time < 300 &&
      Math.abs(tapX - lastTap.x) < 60 &&
      Math.abs(tapY - lastTap.y) < 60
    ) {
      if (tapTimerRef.current) {
        window.clearTimeout(tapTimerRef.current);
        tapTimerRef.current = 0;
      }

      const consecutive = (lastTap.count || 1) + 1;
      lastTapRef.current = { time: now, x: tapX, y: tapY, count: consecutive };
      try {
        navigator.vibrate?.(18);
      } catch {}

      if (tapX < width * 0.38) {
        seekBy(-10);
        setDoubleTapRipple({ side: "left", count: 10 * (consecutive - 1) });
        window.setTimeout(() => setDoubleTapRipple(null), 580);
      } else if (tapX > width * 0.62) {
        seekBy(10);
        setDoubleTapRipple({ side: "right", count: 10 * (consecutive - 1) });
        window.setTimeout(() => setDoubleTapRipple(null), 580);
      } else {
        togglePlay();
      }
    } else {
      lastTapRef.current = { time: now, x: tapX, y: tapY, count: 1 };
      if (tapTimerRef.current) window.clearTimeout(tapTimerRef.current);
      tapTimerRef.current = window.setTimeout(() => {
        if (activeSheetRef.current !== null) {
          setActiveSheet(null);
          resetControlsTimeout();
        } else if (!touchStartControlsVisibleRef.current) {
          resetControlsTimeout();
        } else {
          setShowControls(false);
          if (controlsTimerRef.current) window.clearTimeout(controlsTimerRef.current);
        }
        tapTimerRef.current = 0;
      }, 260);
    }

    touchStartRef.current = null;
  };

  // Desktop double-click left/right/center support
  const handleDesktopDoubleClick = (e: React.MouseEvent) => {
    if (desktopClickTimerRef.current) {
      window.clearTimeout(desktopClickTimerRef.current);
      desktopClickTimerRef.current = 0;
    }
    if (isLockedRef.current) {
      revealLockOverlay();
      return;
    }
    if ((e.target as HTMLElement).closest("button, input, .pookiem-sheet")) return;
    const rect = containerRef.current?.getBoundingClientRect();
    if (!rect) return;
    const x = e.clientX - rect.left;
    if (x < rect.width * 0.32) {
      seekBy(-10);
      setDoubleTapRipple({ side: "left", count: 10 });
      window.setTimeout(() => setDoubleTapRipple(null), 580);
    } else if (x > rect.width * 0.68) {
      seekBy(10);
      setDoubleTapRipple({ side: "right", count: 10 });
      window.setTimeout(() => setDoubleTapRipple(null), 580);
    } else {
      toggleFullscreen();
    }
  };

  // Keyboard shortcuts
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (["INPUT", "TEXTAREA"].includes((e.target as HTMLElement).tagName)) return;
      resetControlsTimeout();
      if (e.code === "Space" || e.key === "k" || e.key === "K") {
        e.preventDefault();
        togglePlay();
      } else if (e.code === "ArrowRight" || e.key === "l") {
        seekBy(10);
        setDoubleTapRipple({ side: "right", count: 10 });
        window.setTimeout(() => setDoubleTapRipple(null), 500);
      } else if (e.code === "ArrowLeft" || e.key === "j") {
        seekBy(-10);
        setDoubleTapRipple({ side: "left", count: 10 });
        window.setTimeout(() => setDoubleTapRipple(null), 500);
      } else if (e.code === "ArrowUp") {
        e.preventDefault();
        handleVolumeChange(volume + 0.1);
        triggerHud(`Volume ${Math.round(Math.min(1, volume + 0.1) * 100)}%`);
      } else if (e.code === "ArrowDown") {
        e.preventDefault();
        handleVolumeChange(volume - 0.1);
        triggerHud(`Volume ${Math.round(Math.max(0, volume - 0.1) * 100)}%`);
      } else if (e.key === "f" || e.key === "F") {
        toggleFullscreen();
      } else if (e.key === "m" || e.key === "M") {
        toggleMute();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [togglePlay, seekBy, handleVolumeChange, volume, triggerHud, toggleFullscreen, toggleMute, resetControlsTimeout]);

  const currentEpisode = useMemo(() => {
    if (!epParam || !movie?.videos) return null;
    return movie.videos.find((v) => v.id === epParam) || null;
  }, [epParam, movie?.videos]);

  const seriesEpisodes = useMemo(() => {
    if (movie?.type !== "series" || !movie?.videos) return [];
    const season = currentEpisode?.season || 1;
    return movie.videos
      .filter((v) => v.season === season)
      .sort((a, b) => (a.episode || 0) - (b.episode || 0));
  }, [movie?.type, movie?.videos, currentEpisode?.season]);

  // Active external/custom WebVTT track URL (when using Native engine)
  const activeVttUrl = useMemo(() => {
    if (selectedSubKey === "custom" && customSubUrl) return customSubUrl;
    if (selectedSubKey.startsWith("ext_")) {
      const idx = parseInt(selectedSubKey.replace("ext_", ""), 10);
      return externalSubs[idx]?.url || "";
    }
    return "";
  }, [selectedSubKey, customSubUrl, externalSubs]);

  const remainingTime = Math.max(0, (duration || 0) - currentTime);

  return (
    <div className="min-h-screen text-[#1b0a12] pb-20 flex flex-col">
      <ScrollProgressBar />

      {/* No TravelingBow on player page: small bow kept spawning over the player. */}

      {/* Refined Dark Ink Capsule Header */}
      {!isFullscreen && (
        <div className="fixed top-3.5 left-1/2 -translate-x-1/2 z-50 w-auto max-w-[95vw]">
          <div className="ink-capsule relative flex items-center gap-1.5 sm:gap-2 px-3 py-1.5 rounded-full">
            <div className="absolute inset-x-6 top-0 h-[1px] bg-gradient-to-r from-transparent via-white/30 to-transparent pointer-events-none" />
            <button
              type="button"
              onClick={() => router.push("/")}
              className="px-2.5 py-0.5 rounded-full font-display text-lg sm:text-xl tracking-tight text-[#fffafc] hover:opacity-90 active:scale-95 transition-all"
              title="PookieM"
            >
              Pk<span className="pkm-logo-m-sm">M</span>
            </button>

            <div className="h-4 w-[1px] bg-[#fffafc]/15" />

            <span className="ink-capsule-pill px-3 py-1 rounded-full text-[#fffafc] text-[11px] font-extrabold tracking-wide">
              Player
            </span>

            <button
              type="button"
              onClick={() => router.back()}
              aria-label="Back"
              className="p-2 rounded-full text-[#fffafc]/75 hover:text-[#fffafc] hover:bg-[#fffafc]/12 active:scale-90 transition-all"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
            </button>

            <div className="h-4 w-[1px] bg-[#fffafc]/15" />

            <ThemeToggle variant="inline" />
          </div>
        </div>
      )}

      {/* Centered Letter-Spawning PookieM Header */}
      {!isFullscreen && (
        <div className="px-4 sm:px-8 pt-20 sm:pt-24">
          <PookieMHeader bowAnchorRef={heroBowRef} />
        </div>
      )}

      <main className="max-w-7xl mx-auto w-full px-4 sm:px-8 space-y-5 sm:space-y-6 flex-1">
        {loading ? (
          <>
          <div className="relative overflow-hidden aspect-video w-full rounded-[28px] border border-[#1b0a12]/15 bg-black shadow-[0_24px_70px_rgba(0,0,0,0.28)] flex flex-col items-center justify-center gap-4 text-[#fffafc]">
            {effectiveBackdropUrl && (
              <img
                src={effectiveBackdropUrl}
                alt=""
                aria-hidden="true"
                className="absolute inset-0 w-full h-full object-cover opacity-20 blur-sm scale-105 pointer-events-none"
              />
            )}
            <div className="absolute inset-0 bg-gradient-to-t from-black via-black/60 to-black/85 pointer-events-none" />
            <div className="relative z-10 flex flex-col items-center gap-4 px-6 text-center">
              {effectiveLogoUrl && !logoFailed ? (
                <img
                  src={effectiveLogoUrl}
                  alt={movie?.cleanTitle || "Starting stream"}
                  onError={() => setLogoFailed(true)}
                  className="max-h-16 sm:max-h-24 md:max-h-28 max-w-[230px] sm:max-w-[320px] w-auto object-contain select-none"
                />
              ) : (
                <span className="font-display text-2xl sm:text-4xl tracking-wide text-[#fffafc] max-w-[85vw] truncate">
                  {movie?.cleanTitle || "PookieM"}
                </span>
              )}
            </div>
          </div>
          {/* Reserve the file-card space so it does not pop in after load. */}
          <div
            aria-hidden="true"
            className="rounded-[24px] sm:rounded-[28px] bg-[#fffafc]/95 border border-[#1b0a12]/10 shadow-[0_14px_40px_rgba(27,10,18,0.06)] p-4 sm:p-5 min-h-[76px] sm:min-h-[84px]"
          />
          </>
        ) : !activeQuality ? (
          <div className="rounded-[28px] bg-[#fffafc]/95 border border-[#1b0a12]/10 shadow-[0_14px_40px_rgba(27,10,18,0.08)] p-8 sm:p-10 max-w-md mx-auto text-center space-y-4">
            <h1 className="text-xl font-extrabold text-[#1b0a12]">
              No playable stream found
            </h1>
            <p className="text-xs sm:text-sm text-[#1b0a12]/65">
              No stream found for this title right now.
            </p>
            <button
              type="button"
              onClick={() => router.back()}
              className="ink-capsule-pill rounded-full px-6 py-2.5 text-sm font-extrabold text-[#fffafc] shadow-[0_10px_26px_rgba(255,77,124,0.35)] hover:brightness-110 active:scale-[0.98] transition-all"
            >
              Go Back
            </button>
          </div>
        ) : (
          <>
            {/* Framed Advanced Multi-Track Theatre Player */}
            <div
              ref={containerRef}
              onTouchStart={handleTouchStart}
              onTouchMove={handleTouchMove}
              onTouchEnd={handleTouchEnd}
              onDoubleClick={handleDesktopDoubleClick}
              onMouseMove={() => {
                if (Date.now() - lastTouchTimeRef.current < 800) return;
                resetControlsTimeout();
              }}
              onContextMenu={(e) => e.preventDefault()}
              style={{
                filter: `brightness(${brightness})`,
                touchAction: "manipulation",
              }}
              className={`relative w-full overflow-hidden border border-[#1b0a12]/15 bg-black text-[#fffafc] select-none shadow-[0_26px_80px_rgba(27,10,18,0.28)] ${
                isFullscreen
                  ? "fixed inset-0 z-[100] rounded-none border-0 h-[100dvh]"
                  : "aspect-video rounded-[26px] sm:rounded-[30px]"
              }`}
            >
              {/* Dual Engine: WASM (MKV / Dolby / Multi-Audio) or Native HTML5 */}
              {playerEngine === "wasm" && moviReady ? (
                <movi-player
                  ref={moviRef}
                  key={`wasm_${activeQuality.streamUrl}`}
                  src={activeQuality.streamUrl}
                  poster={movie?.backdropUrl || movie?.posterUrl || undefined}
                  autoplay
                  playsinline
                  thumb=""
                  preload="auto"
                  theme="dark"
                  objectfit={aspectMode}
                  className="w-full h-full pointer-events-none"
                  style={{
                    width: "100%",
                    height: "100%",
                    pointerEvents: "none",
                    objectFit: aspectMode,
                  }}
                />
              ) : (
                <video
                  ref={videoRef}
                  key={`native_${activeQuality.streamUrl}`}
                  src={activeQuality.streamUrl}
                  autoPlay
                  playsInline
                  crossOrigin="anonymous"
                  onPlay={() => {
                    const wasPaused = !isPlayingRef.current;
                    setIsPlaying(true);
                    if (wasPaused && !isLockedRef.current) {
                      resetControlsTimeout();
                    }
                  }}
                  onPause={() => {
                    setIsPlaying(false);
                    if (!isLockedRef.current) {
                      setShowControls(true);
                    }
                  }}
                  onWaiting={() => setIsBuffering(true)}
                  onCanPlay={() => {
                    setIsBuffering(false);
                    setHasFirstFrame(true);
                  }}
                  onPlaying={() => {
                    setIsBuffering(false);
                    setIsPlaying(true);
                    setHasFirstFrame(true);
                    if (!isLockedRef.current) resetControlsTimeout();
                  }}
                  onError={() => setVideoError(true)}
                  onTimeUpdate={() => {
                    const v = videoRef.current;
                    if (!v) return;
                    setCurrentTime(v.currentTime);
                    if (v.currentTime > 0) setHasFirstFrame(true);
                    setDuration(v.duration || 0);
                    if (v.buffered?.length && v.duration) {
                      setBufferedPercent(
                        Math.min(100, Math.round((v.buffered.end(v.buffered.length - 1) / v.duration) * 100))
                      );
                    }
                    if (movie && v.currentTime > 15 && v.duration && Math.floor(v.currentTime) % 5 === 0) {
                      saveProgress(v.currentTime, v.duration);
                    }
                  }}
                  onLoadedMetadata={() => {
                    if (videoRef.current) {
                      setDuration(videoRef.current.duration || 0);
                      videoRef.current.playbackRate = playbackSpeed;
                    }
                  }}
                  className="w-full h-full pointer-events-none bg-black"
                  style={{ objectFit: aspectMode }}
                >
                  {activeVttUrl && (
                    <track kind="subtitles" src={activeVttUrl} default label="Subtitles" />
                  )}
                </video>
              )}

              {/* Desktop mouse click on background toggles controls only (debounced so double-click seek never flashes HUD) */}
              <div
                onClick={() => {
                  if (Date.now() - lastTouchTimeRef.current < 700) return;
                  if (isLocked) {
                    revealLockOverlay();
                    return;
                  }
                  if (desktopClickTimerRef.current) {
                    window.clearTimeout(desktopClickTimerRef.current);
                  }
                  desktopClickTimerRef.current = window.setTimeout(() => {
                    desktopClickTimerRef.current = 0;
                    if (activeSheetRef.current !== null) {
                      setActiveSheet(null);
                      resetControlsTimeout();
                    } else if (showControlsRef.current) {
                      setShowControls(false);
                      if (controlsTimerRef.current) window.clearTimeout(controlsTimerRef.current);
                    } else {
                      resetControlsTimeout();
                    }
                  }, 210);
                }}
                className="absolute inset-0 z-10"
              />

              {/* Buffering overlay stays mounted; only opacity changes, so
                  the whole player never unmounts/pops. Solid dark surface:
                  no fade to the pale page behind it. */}
              {(
                <div
                  aria-hidden={!showBufferingLogo}
                  onClick={() => {
                    setShowBufferingBack(true);
                    if (bufferingBackTimerRef.current)
                      window.clearTimeout(bufferingBackTimerRef.current);
                    bufferingBackTimerRef.current = window.setTimeout(
                      () => setShowBufferingBack(false),
                      3000
                    );
                  }}
                  className={`absolute inset-0 z-30 flex flex-col items-center justify-center bg-black transition-opacity duration-300 ${
                    showBufferingLogo
                      ? "opacity-100 visible"
                      : "opacity-0 invisible pointer-events-none"
                  }`}
                >
                  {effectiveBackdropUrl && (
                    <img
                      src={effectiveBackdropUrl}
                      alt=""
                      aria-hidden="true"
                      className="absolute inset-0 w-full h-full object-cover opacity-20 blur-sm scale-105 pointer-events-none"
                    />
                  )}
                  <div className="relative z-10 flex flex-col items-center px-6 text-center">
                    {effectiveLogoUrl && !logoFailed ? (
                      <img
                        src={effectiveLogoUrl}
                        alt={movie?.cleanTitle || "Buffering"}
                        onError={() => setLogoFailed(true)}
                        className="max-h-14 sm:max-h-24 md:max-h-28 max-w-[210px] sm:max-w-[300px] w-auto object-contain select-none"
                      />
                    ) : (
                      <span className="font-display text-2xl sm:text-4xl tracking-wide text-[#fffafc] max-w-[85%] truncate">
                        {movie?.cleanTitle || "PookieM"}
                      </span>
                    )}
                  </div>
                </div>
              )}

              {/* Buffering: ONLY logo. Small Back appears only after tap. */}
              {showBufferingLogo && showBufferingBack && !isLocked && (
                <button
                  type="button"
                  onClick={() =>
                    isFullscreen ? toggleFullscreen() : router.back()
                  }
                  className="absolute top-3 left-3 sm:top-4 sm:left-6 z-40 w-9 h-9 rounded-full bg-black/45 backdrop-blur-md border border-white/20 text-[#fffafc] flex items-center justify-center hover:bg-[#ff4d7c] hover:border-[#ff4d7c] active:scale-95 transition-all shadow-lg"
                  aria-label="Back"
                >
                  <ArrowLeft className="w-4 h-4" />
                </button>
              )}

              {/* Double-Tap Left / Right Ripple Feedback */}
              {controlsReady && doubleTapRipple && (
                <div
                  className={`absolute top-0 bottom-0 z-30 w-1/3 flex items-center justify-center pointer-events-none ${
                    doubleTapRipple.side === "left"
                      ? "left-0 bg-gradient-to-r from-[#ff4d7c]/25 to-transparent rounded-r-full"
                      : "right-0 bg-gradient-to-l from-[#ff4d7c]/25 to-transparent rounded-l-full"
                  }`}
                >
                  <div className="px-4 py-2 rounded-full bg-[#1b0a12]/80 backdrop-blur-md border border-[#ff4d7c]/50 text-xs sm:text-sm font-extrabold text-[#fffafc] flex items-center gap-1.5 shadow-[0_10px_28px_rgba(0,0,0,0.45)] animate-bounce">
                    {doubleTapRipple.side === "left" ? (
                      <>
                        <RotateCcw className="w-4 h-4 text-[#ff4d7c]" />
                        <span>-{doubleTapRipple.count}s</span>
                      </>
                    ) : (
                      <>
                        <span>+{doubleTapRipple.count}s</span>
                        <RotateCw className="w-4 h-4 text-[#ff4d7c]" />
                      </>
                    )}
                  </div>
                </div>
              )}

              {/* 2x Speed Long-Press Badge */}
              {controlsReady && is2xActive && (
                <div className="absolute top-6 left-1/2 -translate-x-1/2 z-40 px-4 py-1.5 rounded-full ink-capsule-pill text-[#fffafc] text-xs font-extrabold flex items-center gap-1.5 shadow-[0_10px_26px_rgba(255,77,124,0.45)] pointer-events-none">
                  <Zap className="w-3.5 h-3.5 fill-current" />
                  <span>2x Speed</span>
                </div>
              )}

              {/* Brightness / Volume / Scrub Gesture HUDs */}
              {controlsReady && brightnessHud.visible && (
                <div className="absolute left-6 top-1/2 -translate-y-1/2 z-40 px-3.5 py-3 rounded-2xl bg-[#1b0a12]/80 backdrop-blur-md border border-white/15 flex flex-col items-center gap-1.5 pointer-events-none shadow-xl">
                  <Sun className="w-5 h-5 text-[#ff4d7c]" />
                  <span className="tabular-nums text-xs font-extrabold">
                    {Math.round(brightnessHud.value * 100)}%
                  </span>
                </div>
              )}

              {controlsReady && volumeHud.visible && (
                <div className="absolute right-6 top-1/2 -translate-y-1/2 z-40 px-3.5 py-3 rounded-2xl bg-[#1b0a12]/80 backdrop-blur-md border border-white/15 flex flex-col items-center gap-1.5 pointer-events-none shadow-xl">
                  <Volume2 className="w-5 h-5 text-[#ff4d7c]" />
                  <span className="tabular-nums text-xs font-extrabold">
                    {Math.round(volumeHud.value * 100)}%
                  </span>
                </div>
              )}

              {/* YouTube-Style Timeline & Swipe Scene Preview Thumbnail Card */}
              <div
                aria-hidden={!controlsReady || activePreviewTime === null}
                style={
                  scrubHud.visible
                    ? undefined
                    : {
                        left: `clamp(88px, ${scrubberPreview.percent}%, calc(100% - 88px))`,
                      }
                }
                className={`absolute z-40 pointer-events-none transition-all duration-150 ${
                  !controlsReady || activePreviewTime === null
                    ? "opacity-0 scale-95 bottom-16 left-1/2 -translate-x-1/2"
                    : scrubHud.visible
                    ? "opacity-100 scale-100 top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2"
                    : "opacity-100 scale-100 bottom-16 sm:bottom-20 -translate-x-1/2"
                }`}
              >
                <div className="rounded-2xl overflow-hidden bg-[#12070c]/95 border border-white/25 shadow-[0_16px_44px_rgba(0,0,0,0.68)] p-1">
                  <div className="relative w-[156px] sm:w-[196px] aspect-video rounded-xl overflow-hidden bg-[#1b0a12]">
                    {effectiveBackdropUrl && (
                      <img
                        src={effectiveBackdropUrl}
                        alt=""
                        className="absolute inset-0 w-full h-full object-cover opacity-40 blur-[1px]"
                      />
                    )}
                    {playerEngine === "wasm" ? (
                      previewBlobUrl && (
                        <img
                          src={previewBlobUrl}
                          alt="Scene preview"
                          className="relative z-10 w-full h-full object-cover"
                        />
                      )
                    ) : (
                      <video
                        ref={previewVideoRef}
                        key={`prev_${activeQuality.streamUrl}`}
                        src={activeQuality.streamUrl}
                        preload={hasFirstFrame ? "metadata" : "none"}
                        muted
                        playsInline
                        onLoadedMetadata={() => {
                          setPreviewVideoError(false);
                          const pv = previewVideoRef.current;
                          if (pv && pendingPreviewTimeRef.current !== null) {
                            const pending = pendingPreviewTimeRef.current;
                            pendingPreviewTimeRef.current = null;
                            try {
                              pv.currentTime = pending;
                            } catch {}
                          }
                        }}
                        onSeeked={() => {
                          const pv = previewVideoRef.current;
                          setPreviewSeeking(false);
                          if (pv && pv.videoWidth > 0) {
                            setPreviewFrameReady(true);
                          }
                        }}
                        onError={() => {
                          setPreviewVideoError(true);
                          setPreviewSeeking(false);
                        }}
                        className={`relative z-10 w-full h-full object-cover transition-opacity duration-150 ${
                          previewFrameReady && !previewVideoError ? "opacity-100" : "opacity-0"
                        }`}
                      />
                    )}
                    <div className="absolute inset-x-0 bottom-0 h-8 bg-gradient-to-t from-black/80 to-transparent z-20 pointer-events-none" />
                    {previewSeeking && (
                      <div className="absolute top-1.5 right-1.5 z-30 w-2 h-2 rounded-full bg-[#ff4d7c] animate-ping" />
                    )}
                  </div>
                  <div className="flex items-center justify-center gap-1.5 pt-1 pb-0.5 px-2">
                    <span className="tabular-nums text-[11px] font-extrabold text-[#fffafc]">
                      {formatTime(activePreviewTime ?? 0)}
                    </span>
                    {scrubHud.visible && (
                      <span className="tabular-nums text-[11px] font-extrabold text-[#ff7aa0]">
                        ({scrubHud.deltaSec >= 0 ? `+${scrubHud.deltaSec}s` : `${scrubHud.deltaSec}s`})
                      </span>
                    )}
                  </div>
                </div>
              </div>

              {/* Floating Watch Together Reactions inside Player */}
              {roomId && floatingReactions.length > 0 && (
                <div className="absolute inset-0 z-30 pointer-events-none overflow-hidden">
                  {floatingReactions.map((r) => (
                    <span
                      key={r.id}
                      className="float-reaction text-3xl sm:text-4xl"
                      style={{ left: `${r.leftPct}%`, bottom: "16%" }}
                    >
                      {r.emoji}
                    </span>
                  ))}
                </div>
              )}

              {/* Center Action HUD Toast */}
              {controlsReady && hudText && (
                <div className="absolute top-16 left-1/2 -translate-x-1/2 z-40 px-4 py-1.5 rounded-full bg-[#1b0a12]/80 backdrop-blur-md border border-white/15 text-xs font-bold text-[#fffafc] pointer-events-none shadow-xl">
                  {hudText}
                </div>
              )}

              {/* Resume Banner */}
              {controlsReady && showResumeBanner && resumeTimestamp && (
                <div className="absolute top-16 right-4 z-30 flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#1b0a12]/85 backdrop-blur-md border border-[#ff4d7c]/55 shadow-[0_10px_28px_rgba(0,0,0,0.45)]">
                  <button
                    type="button"
                    onClick={() => {
                      const m = getMedia();
                      if (m) m.currentTime = resumeTimestamp;
                      setCurrentTime(resumeTimestamp);
                      setShowResumeBanner(false);
                      triggerHud(`Resumed at ${formatTime(resumeTimestamp)}`);
                    }}
                    className="text-xs font-extrabold text-[#fffafc] hover:text-[#ff7aa0] transition-colors"
                  >
                    Resume {formatTime(resumeTimestamp)}
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowResumeBanner(false)}
                    className="text-[#fffafc]/60 hover:text-[#fffafc] transition-colors"
                    aria-label="Dismiss resume"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              )}

              {/* Screen Locked Unlock Pill (auto-hides until user taps screen) */}
              {isLocked && showUnlockNotice && (
                <div className="absolute top-4 right-4 z-40 flex items-center gap-2">
                  <span className="px-3 py-1.5 rounded-full bg-[#1b0a12]/80 backdrop-blur-md border border-white/15 text-[11px] font-bold text-[#fffafc]">
                    Tap lock to unlock
                  </span>
                  <button
                    type="button"
                    onClick={toggleScreenLock}
                    className="w-10 h-10 rounded-full ink-capsule-pill text-[#fffafc] flex items-center justify-center shadow-[0_8px_22px_rgba(255,77,124,0.45)] hover:brightness-110 active:scale-95 transition-all"
                    aria-label="Unlock controls"
                  >
                    <Lock className="w-4 h-4" />
                  </button>
                </div>
              )}

              {/* HEVC warning: shown before play when this browser cannot decode HEVC */}
              {showHevcWarning && (
                <div className="absolute inset-0 z-50 bg-[#1b0a12]/92 backdrop-blur-md flex flex-col items-center justify-center p-6 pb-24 text-center space-y-4">
                  <p className="text-base sm:text-lg font-extrabold text-[#fffafc]">HEVC file</p>
                  <p className="text-sm font-bold text-[#fffafc]/85 max-w-md">
                    This file is H.265/HEVC. Your browser may not play it.
                    Try Software Decoding, switch file, or play anyway.
                  </p>
                  <div className="flex flex-wrap items-center justify-center gap-3">
                    <button
                      type="button"
                      onClick={() => {
                        setHevcWarningDismissed(true);
                        if (playerEngine !== "wasm") switchEngine("wasm");
                      }}
                      className="ink-capsule-pill rounded-full px-5 py-2.5 text-xs font-extrabold text-[#fffafc] shadow-[0_10px_26px_rgba(255,77,124,0.4)] hover:brightness-110 active:scale-[0.98] transition-all"
                    >
                      Try Software Decoding
                    </button>
                    {qualities.length > 1 && (
                      <button
                        type="button"
                        onClick={() => {
                          setHevcWarningDismissed(true);
                          setShowEpisodeFiles(true);
                          window.setTimeout(
                            () => window.scrollTo({ top: document.body.scrollHeight, behavior: "smooth" }),
                            50
                          );
                        }}
                        className="rounded-full px-5 py-2.5 text-xs font-bold bg-white/10 hover:bg-white/20 border border-white/20 text-[#fffafc] transition-all"
                      >
                        Switch File
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => setHevcWarningDismissed(true)}
                      className="rounded-full px-5 py-2.5 text-xs font-bold bg-white/10 hover:bg-white/20 border border-white/20 text-[#fffafc] transition-all"
                    >
                      Play Anyway
                    </button>
                  </div>
                </div>
              )}

              {/* Codec auto-switch notice */}
              {codecNotice && controlsReady && (
                <div className="absolute top-16 left-1/2 -translate-x-1/2 z-40 w-[92%] max-w-md px-4 py-2.5 rounded-2xl bg-[#1b0a12]/88 backdrop-blur-md border border-[#ff4d7c]/50 text-[11px] sm:text-xs font-bold text-[#fffafc] text-center shadow-xl">
                  {codecNotice}
                  <button
                    type="button"
                    onClick={() => setCodecNotice(null)}
                    className="ml-2 text-[#ff7aa0] font-extrabold"
                    aria-label="Dismiss codec notice"
                  >
                    OK
                  </button>
                </div>
              )}

              {/* Playback Error Overlay */}
              {videoError && (
                <div className="absolute inset-0 z-50 bg-[#1b0a12]/92 backdrop-blur-md flex flex-col items-center justify-center p-6 pb-24 text-center space-y-4">
                  <p className="text-sm sm:text-base font-bold text-[#fffafc] max-w-md">
                    Browser couldn&apos;t decode this file. Try switching to{" "}
                    {playerEngine === "wasm" ? "Native" : "WASM"} Engine or picking another file.
                  </p>
                  <div className="flex flex-wrap items-center justify-center gap-3">
                    <button
                      type="button"
                      onClick={() =>
                        switchEngine(playerEngine === "wasm" ? "native" : "wasm")
                      }
                      className="ink-capsule-pill rounded-full px-5 py-2.5 text-xs font-extrabold text-[#fffafc] shadow-[0_10px_26px_rgba(255,77,124,0.4)] hover:brightness-110 active:scale-[0.98] transition-all"
                    >
                      Switch to {playerEngine === "wasm" ? "Native" : "WASM"} Engine
                    </button>
                    {qualities.length > 1 && (
                      <button
                        type="button"
                        onClick={() => {
                          setVideoError(false);
                          setShowEpisodeFiles(true);
                          window.setTimeout(
                            () => window.scrollTo({ top: document.body.scrollHeight, behavior: "smooth" }),
                            50
                          );
                        }}
                        className="rounded-full px-5 py-2.5 text-xs font-bold bg-white/10 hover:bg-white/20 border border-white/20 text-[#fffafc] transition-all"
                      >
                        Switch File
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => router.back()}
                      className="rounded-full px-5 py-2.5 text-xs font-bold bg-white/10 hover:bg-white/20 border border-white/20 text-[#fffafc] transition-all"
                    >
                      Go Back
                    </button>
                  </div>
                </div>
              )}

              {/* Top Controls Bar */}
              {!isLocked && controlsReady && (
                <div
                  className={`pookiem-controls absolute top-0 left-0 right-0 z-30 flex items-center justify-between gap-2 sm:gap-3 px-3 sm:px-6 py-2.5 sm:py-4 transition-opacity duration-300 ${
                    showControls ? "opacity-100" : "opacity-0 pointer-events-none"
                  }`}
                >
                  <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
                    <button
                      type="button"
                      onClick={() =>
                        isFullscreen ? toggleFullscreen() : router.back()
                      }
                      className="w-9 h-9 rounded-full bg-black/45 backdrop-blur-md border border-white/20 text-[#fffafc] flex items-center justify-center hover:bg-[#ff4d7c] hover:border-[#ff4d7c] active:scale-95 transition-all shrink-0 shadow-lg"
                      aria-label="Back"
                    >
                      <ArrowLeft className="w-4 h-4" />
                    </button>
                    <div className="min-w-0 drop-shadow-[0_1px_4px_rgba(0,0,0,0.9)]">
                      <h1 className="font-extrabold text-xs sm:text-sm text-[#fffafc] truncate">
                        {movie?.cleanTitle || activeQuality.file_name}
                        {currentEpisode
                          ? ` · S${currentEpisode.season} E${currentEpisode.episode}`
                          : ""}
                      </h1>
                      <p className="text-[10px] sm:text-[11px] font-semibold text-white/80 truncate">
                        {activeQuality.qualityBadge}
                        {activeQuality.file_size > 0
                          ? ` · ${formatBytes(activeQuality.file_size)}`
                          : ""}
                        {` · ${playerEngine === "wasm" ? "WASM" : "Native"}`}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    {roomId && (
                      <button
                        type="button"
                        onClick={() => {
                          setActiveSheet(activeSheet === "chat" ? null : "chat");
                          resetControlsTimeout();
                        }}
                        className={`relative px-2.5 sm:px-3 py-1.5 rounded-full backdrop-blur-md border text-xs font-bold inline-flex items-center gap-1.5 transition-all ${
                          activeSheet === "chat"
                            ? "ink-capsule-pill border-transparent text-[#fffafc] shadow-[0_6px_16px_rgba(255,77,124,0.4)]"
                            : "bg-black/45 border-white/20 text-[#fffafc] hover:bg-black/70 hover:border-[#ff4d7c]/60"
                        }`}
                      >
                        <MessageCircle className="w-3.5 h-3.5" />
                        <span className="hidden sm:inline">Chat</span>
                        {unreadCount > 0 && (
                          <span className="px-1.5 rounded-full bg-[#ff4d7c] text-[#fffafc] text-[9px] font-extrabold">
                            {unreadCount}
                          </span>
                        )}
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={() => {
                        setActiveSheet(activeSheet === "audio" ? null : "audio");
                        resetControlsTimeout();
                      }}
                      className={`px-2.5 sm:px-3 py-1.5 rounded-full backdrop-blur-md border text-xs font-bold inline-flex items-center gap-1.5 transition-all ${
                        activeSheet === "audio"
                          ? "ink-capsule-pill border-transparent text-[#fffafc] shadow-[0_6px_16px_rgba(255,77,124,0.4)]"
                          : "bg-black/45 border-white/20 text-[#fffafc] hover:bg-black/70 hover:border-[#ff4d7c]/60"
                      }`}
                    >
                      <Languages className="w-3.5 h-3.5" />
                      <span className="hidden sm:inline">Audio</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        setActiveSheet(activeSheet === "subtitles" ? null : "subtitles");
                        resetControlsTimeout();
                      }}
                      className={`px-2.5 sm:px-3 py-1.5 rounded-full backdrop-blur-md border text-xs font-bold inline-flex items-center gap-1.5 transition-all ${
                        activeSheet === "subtitles" || selectedSubKey !== "off"
                          ? "ink-capsule-pill border-transparent text-[#fffafc] shadow-[0_6px_16px_rgba(255,77,124,0.4)]"
                          : "bg-black/45 border-white/20 text-[#fffafc] hover:bg-black/70 hover:border-[#ff4d7c]/60"
                      }`}
                    >
                      <Subtitles className="w-3.5 h-3.5" />
                      <span className="hidden sm:inline">Subtitles</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        setActiveSheet(activeSheet === "settings" ? null : "settings");
                        resetControlsTimeout();
                      }}
                      className={`w-8 h-8 sm:w-9 sm:h-9 rounded-full backdrop-blur-md border flex items-center justify-center transition-all ${
                        activeSheet === "settings"
                          ? "ink-capsule-pill border-transparent text-[#fffafc] shadow-[0_6px_16px_rgba(255,77,124,0.4)]"
                          : "bg-black/45 border-white/20 text-[#fffafc] hover:bg-black/70 hover:border-[#ff4d7c]/60"
                      }`}
                      aria-label="Player Settings"
                    >
                      <Settings className="w-4 h-4" />
                    </button>

                    <button
                      type="button"
                      onClick={toggleScreenLock}
                      className="w-8 h-8 sm:w-9 sm:h-9 rounded-full bg-black/45 backdrop-blur-md border border-white/20 text-[#fffafc] flex items-center justify-center hover:bg-black/70 hover:border-[#ff4d7c]/60 transition-all"
                      aria-label="Lock screen"
                    >
                      <Unlock className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              )}

              {/* Center Triad Controls (-10s, Play/Pause, +10s) */}
              {!isLocked && controlsReady && (
                <div
                  className={`absolute inset-0 z-20 flex items-center justify-center gap-6 sm:gap-12 pointer-events-none transition-opacity duration-300 ${
                    showControls ? "opacity-100" : "opacity-0"
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => {
                      seekBy(-10);
                      setDoubleTapRipple({ side: "left", count: 10 });
                      window.setTimeout(() => setDoubleTapRipple(null), 500);
                    }}
                    className={`w-10 h-10 sm:w-12 sm:h-12 rounded-full bg-[#1b0a12]/55 backdrop-blur-md border border-white/20 flex items-center justify-center hover:bg-[#ff4d7c] hover:border-[#ff4d7c] transition-all active:scale-90 shadow-lg ${
                      showControls ? "pointer-events-auto" : "pointer-events-none"
                    }`}
                    aria-label="Rewind 10 seconds"
                  >
                    <RotateCcw className="w-4 h-4 sm:w-5 sm:h-5" />
                  </button>

                  <button
                    type="button"
                    onClick={togglePlay}
                    className={`w-[52px] h-[52px] sm:w-16 sm:h-16 rounded-full ink-capsule-pill text-[#fffafc] shadow-[0_12px_32px_rgba(255,77,124,0.5)] flex items-center justify-center hover:scale-105 hover:brightness-110 active:scale-95 transition-all ${
                      showControls ? "pointer-events-auto" : "pointer-events-none"
                    }`}
                    aria-label={isPlaying ? "Pause" : "Play"}
                  >
                    {isPlaying ? (
                      <Pause className="w-5 h-5 sm:w-7 sm:h-7 fill-current" />
                    ) : (
                      <Play className="w-5 h-5 sm:w-7 sm:h-7 fill-current ml-0.5" />
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      seekBy(10);
                      setDoubleTapRipple({ side: "right", count: 10 });
                      window.setTimeout(() => setDoubleTapRipple(null), 500);
                    }}
                    className={`w-10 h-10 sm:w-12 sm:h-12 rounded-full bg-[#1b0a12]/55 backdrop-blur-md border border-white/20 flex items-center justify-center hover:bg-[#ff4d7c] hover:border-[#ff4d7c] transition-all active:scale-90 shadow-lg ${
                      showControls ? "pointer-events-auto" : "pointer-events-none"
                    }`}
                    aria-label="Forward 10 seconds"
                  >
                    <RotateCw className="w-4 h-4 sm:w-5 sm:h-5" />
                  </button>
                </div>
              )}

              {/* Bottom Scrubber & Action Bar */}
              {!isLocked && controlsReady && (
                <div
                  className={`pookiem-controls absolute bottom-0 left-0 right-0 z-30 px-3 sm:px-6 pb-2.5 sm:pb-4 pt-3 sm:pt-5 space-y-1.5 sm:space-y-2.5 transition-opacity duration-300 drop-shadow-[0_1px_4px_rgba(0,0,0,0.9)] ${
                    showControls ? "opacity-100" : "opacity-0 pointer-events-none"
                  }`}
                >
                  {/* Scrubber with Preview-First Seeking (only jumps playback once scrubbing stops) */}
                  <div className="flex items-center gap-2.5 sm:gap-3">
                    <span className="tabular-nums text-[11px] font-semibold text-[#fffafc]/90 w-11 sm:w-12 text-right">
                      {formatTime(scrubDraftTime !== null ? scrubDraftTime : currentTime)}
                    </span>
                    <div
                      ref={scrubberTrackRef}
                      onMouseMove={(e) => updateScrubberPreviewFromClientX(e.clientX)}
                      onMouseLeave={() => {
                        if (!isScrubbingTimelineRef.current) {
                          setScrubberPreview((p) => (p.visible ? { ...p, visible: false } : p));
                        }
                      }}
                      onTouchStart={(e) => {
                        isScrubbingTimelineRef.current = true;
                        if (e.touches[0]) {
                          updateScrubberPreviewFromClientX(e.touches[0].clientX);
                        }
                      }}
                      onTouchMove={(e) => {
                        if (e.touches[0]) {
                          updateScrubberPreviewFromClientX(e.touches[0].clientX);
                        }
                      }}
                      onTouchEnd={commitTimelineScrub}
                      onTouchCancel={() => {
                        isScrubbingTimelineRef.current = false;
                        scrubDraftTimeRef.current = null;
                        setScrubDraftTime(null);
                        setScrubberPreview((p) => (p.visible ? { ...p, visible: false } : p));
                      }}
                      className="relative flex-1 flex items-center h-6"
                    >
                      <div className="absolute left-0 right-0 h-1.5 rounded-full bg-white/20 overflow-hidden pointer-events-none">
                        <div
                          className="absolute inset-y-0 left-0 bg-white/30 rounded-full"
                          style={{ width: `${bufferedPercent}%` }}
                        />
                        <div
                          className="absolute inset-y-0 left-0 bg-gradient-to-r from-[#ff4d7c] to-[#ff7aa0] rounded-full shadow-[0_0_10px_rgba(255,77,124,0.7)]"
                          style={{
                            width: `${
                              duration > 0
                                ? Math.min(
                                    100,
                                    Math.max(
                                      0,
                                      ((scrubDraftTime !== null ? scrubDraftTime : currentTime) /
                                        duration) *
                                        100
                                    )
                                  )
                                : 0
                            }%`,
                          }}
                        />
                      </div>
                      <input
                        type="range"
                        min={0}
                        max={duration || 100}
                        value={scrubDraftTime !== null ? scrubDraftTime : currentTime}
                        onPointerDown={() => {
                          isScrubbingTimelineRef.current = true;
                        }}
                        onMouseDown={() => {
                          isScrubbingTimelineRef.current = true;
                        }}
                        onPointerUp={commitTimelineScrub}
                        onMouseUp={commitTimelineScrub}
                        onChange={(e) => {
                          if (roomId && !canControl) {
                            triggerHud("Only host controls playback");
                            resetControlsTimeout();
                            return;
                          }
                          const t = Number(e.target.value);
                          const pct = duration > 0 ? Math.max(0, Math.min(100, (t / duration) * 100)) : 0;

                          // If user is actively dragging/holding the timeline bar: show scene preview ONLY (commit playback when released)
                          if (isScrubbingTimelineRef.current) {
                            scrubDraftTimeRef.current = t;
                            setScrubDraftTime(t);
                            setScrubberPreview({ visible: true, time: t, percent: pct });
                            resetControlsTimeout();
                            return;
                          }

                          // Direct tap / keyboard seek when not mid-drag commits immediately
                          const m = getMedia();
                          if (m) m.currentTime = t;
                          setCurrentTime(t);
                          if (roomId && canControl && !isRemoteSyncRef.current) {
                            broadcastPlayback({ isPlaying: !m?.paused, currentTime: t });
                          }
                          resetControlsTimeout();
                        }}
                        className="relative z-10 w-full h-4 cursor-pointer accent-[#ff4d7c] bg-transparent"
                      />
                    </div>
                    <button
                      type="button"
                      onClick={() => setShowRemainingTime((v) => !v)}
                      className="tabular-nums text-[11px] font-semibold text-[#fffafc]/90 w-12 sm:w-14 text-left hover:text-[#ff7aa0] transition-colors"
                      title="Toggle remaining / total time"
                    >
                      {duration <= 0
                        ? "--:--"
                        : showRemainingTime
                        ? `-${formatTime(
                            Math.max(
                              0,
                              (duration || 0) -
                                (scrubDraftTime !== null ? scrubDraftTime : currentTime)
                            )
                          )}`
                        : formatTime(duration)}
                    </button>
                  </div>

                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5 sm:gap-2">
                      <button
                        type="button"
                        onClick={toggleMute}
                        className="p-2 rounded-full bg-white/10 hover:bg-white/20 border border-white/10 transition-colors"
                        aria-label={isMuted ? "Unmute" : "Mute"}
                      >
                        {isMuted ? (
                          <VolumeX className="w-4 h-4 text-[#ff4d7c]" />
                        ) : (
                          <Volume2 className="w-4 h-4" />
                        )}
                      </button>

                      <input
                        type="range"
                        min={0}
                        max={1}
                        step={0.05}
                        value={isMuted ? 0 : volume}
                        onChange={(e) => handleVolumeChange(Number(e.target.value))}
                        className="hidden sm:block w-20 h-1 accent-[#ff4d7c] cursor-pointer"
                        aria-label="Volume"
                      />

                      <button
                        type="button"
                        onClick={cycleAspectMode}
                        className="px-3 py-1 rounded-full bg-white/10 hover:bg-[#ff4d7c] border border-white/15 text-[11px] font-bold transition-colors"
                      >
                        {aspectMode === "contain"
                          ? "Fit"
                          : aspectMode === "cover"
                          ? "Fill"
                          : "Stretch"}
                      </button>
                    </div>

                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() =>
                          handleSpeedChange(
                            SPEEDS[(SPEEDS.indexOf(playbackSpeed) + 1) % SPEEDS.length]
                          )
                        }
                        className="px-3 py-1 rounded-full bg-white/10 hover:bg-[#ff4d7c] border border-white/15 tabular-nums text-[11px] font-bold transition-colors"
                      >
                        {playbackSpeed}x
                      </button>

                      {playerEngine === "native" && (
                        <button
                          type="button"
                          onClick={togglePiP}
                          className="p-2 rounded-full bg-white/10 hover:bg-white/20 border border-white/10 transition-colors"
                          aria-label="Picture in Picture"
                        >
                          <PictureInPicture2 className="w-4 h-4" />
                        </button>
                      )}

                      <button
                        type="button"
                        onClick={toggleFullscreen}
                        className="p-2 rounded-full bg-white/10 hover:bg-[#ff4d7c] border border-white/15 transition-colors"
                        aria-label="Toggle Fullscreen"
                      >
                        {isFullscreen ? (
                          <Minimize2 className="w-4 h-4" />
                        ) : (
                          <Maximize2 className="w-4 h-4" />
                        )}
                      </button>
                    </div>
                  </div>
                </div>
              )}

              {/* Bottom Drawer Sheets: Audio, Subtitles, Settings, Chat */}
              {activeSheet && (
                <div className="pookiem-sheet absolute inset-x-0 bottom-0 z-40 rounded-t-[24px] bg-[#1b0a12]/92 backdrop-blur-2xl border-t border-white/15 shadow-[0_-16px_48px_rgba(0,0,0,0.45)] p-5 sm:p-6 pb-8 max-h-[88%] overflow-y-auto overscroll-contain space-y-4">
                  <div className="w-10 h-1 rounded-full bg-white/20 mx-auto -mt-1 mb-1" />
                  <div className="flex items-center justify-between">
                    <h3 className="font-extrabold text-sm sm:text-base text-[#fffafc] flex items-center gap-2">
                      {activeSheet === "audio" && (
                        <>
                          <Languages className="w-4 h-4 text-[#ff4d7c]" />
                          <span>Audio Tracks</span>
                        </>
                      )}
                      {activeSheet === "subtitles" && (
                        <>
                          <Subtitles className="w-4 h-4 text-[#ff4d7c]" />
                          <span>Subtitles</span>
                        </>
                      )}
                      {activeSheet === "settings" && (
                        <>
                          <Sliders className="w-4 h-4 text-[#ff4d7c]" />
                          <span>Player Settings</span>
                        </>
                      )}
                      {activeSheet === "chat" && (
                        <>
                          <Heart className="w-4 h-4 text-[#ff4d7c] fill-current" />
                          <span>
                            Watch Together · {roomId}
                            {partnerName ? ` (${partnerName})` : ""}
                          </span>
                        </>
                      )}
                    </h3>
                    <button
                      type="button"
                      onClick={() => setActiveSheet(null)}
                      className="p-2 rounded-full bg-white/10 hover:bg-[#ff4d7c] border border-white/15 text-[#fffafc] transition-colors"
                      aria-label="Close menu"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>

                  {/* CHAT SHEET */}
                  {activeSheet === "chat" && (
                    <div className="space-y-3">
                      <div className="flex items-center justify-between gap-1 bg-white/[0.06] px-3 py-1.5 rounded-2xl border border-white/10">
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

                      <div className="h-44 overflow-y-auto space-y-2 pr-1">
                        {messages.length === 0 ? (
                          <p className="text-center text-xs font-medium text-[#f7dce6]/65 py-8">
                            Send a cute reaction or message while watching together.
                          </p>
                        ) : (
                          messages.map((m) => {
                            const isMe = m.senderId === clientId;
                            if (m.senderId === "system") {
                              return (
                                <div key={m.id} className="text-center">
                                  <span className="inline-block px-2.5 py-0.5 rounded-full bg-white/10 text-[10px] font-semibold text-[#f7dce6]/80">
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
                                <span className="text-[10px] font-semibold text-[#f7dce6]/60 mb-0.5 px-1">
                                  {isMe ? "You" : m.sender}
                                </span>
                                <div
                                  className={`max-w-[85%] px-3.5 py-1.5 rounded-2xl text-xs font-medium ${
                                    isMe
                                      ? "bg-[#ff4d7c] text-[#fffafc] rounded-br-sm shadow-[0_4px_14px_rgba(255,77,124,0.3)]"
                                      : "bg-white/15 text-[#fffafc] rounded-bl-sm"
                                  }`}
                                >
                                  {m.text}
                                </div>
                              </div>
                            );
                          })
                        )}
                        {partnerTyping && (
                          <p className="text-[11px] font-semibold text-[#ff7aa0] italic px-1">
                            {partnerName || "Partner"} is typing...
                          </p>
                        )}
                        <div ref={chatEndRef} />
                      </div>

                      <form
                        onSubmit={(e) => {
                          e.preventDefault();
                          if (!chatInput.trim()) return;
                          sendChat(chatInput);
                          setChatInput("");
                          sendTyping(false);
                        }}
                        className="flex items-center gap-2"
                      >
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
                          placeholder="Message your partner..."
                          className="flex-1 px-4 py-2 rounded-full bg-white/10 border border-white/20 text-xs text-[#fffafc] placeholder:text-[#fffafc]/45 focus:outline-none focus:border-[#ff4d7c]"
                        />
                        <button
                          type="submit"
                          className="p-2.5 rounded-full ink-capsule-pill text-[#fffafc] hover:brightness-110 active:scale-95 transition-all"
                          aria-label="Send message"
                        >
                          <Send className="w-3.5 h-3.5" />
                        </button>
                      </form>
                    </div>
                  )}

                  {/* AUDIO SHEET */}
                  {activeSheet === "audio" && (
                    <div className="space-y-2">
                      {audioTracks.length > 0 ? (
                        audioTracks.map((t, idx) => (
                          <button
                            key={String(t.id)}
                            type="button"
                            onClick={() => switchAudioTrack(idx, t.label)}
                            className={`w-full flex items-center justify-between gap-3 px-4 py-3 rounded-2xl border text-left transition-all ${
                              selectedAudioIdx === idx
                                ? "ink-capsule-pill border-transparent text-[#fffafc] shadow-[0_8px_20px_rgba(255,77,124,0.35)]"
                                : "bg-white/[0.06] border-white/10 hover:bg-white/[0.12] text-[#fffafc]"
                            }`}
                          >
                            <div className="min-w-0">
                              <p className="text-xs sm:text-sm font-extrabold truncate">
                                {t.label}
                              </p>
                              {(t.detail || t.codec) && (
                                <p
                                  className={`text-[10px] font-semibold truncate ${
                                    selectedAudioIdx === idx
                                      ? "text-[#fffafc]/80"
                                      : "text-[#f7dce6]/65"
                                  }`}
                                >
                                  {[t.codec, t.detail].filter(Boolean).join(" · ")}
                                </p>
                              )}
                            </div>
                            {selectedAudioIdx === idx && <Check className="w-4 h-4 shrink-0" />}
                          </button>
                        ))
                      ) : (
                        <div className="space-y-2">
                          <p className="text-xs font-medium text-[#f7dce6]/80">
                            {playerEngine === "wasm"
                              ? "Scanning embedded audio tracks or single-track stream."
                              : "Switch to WASM Engine in Settings to inspect & switch embedded MKV audio tracks."}
                          </p>
                          {activeQuality.audioBadges && activeQuality.audioBadges.length > 0 && (
                            <div className="flex flex-wrap gap-2 pt-1">
                              {activeQuality.audioBadges.map((aud) => (
                                <span
                                  key={aud}
                                  className="px-3 py-1 rounded-full bg-white/10 border border-white/10 text-[11px] font-bold text-[#fffafc]"
                                >
                                  {aud}
                                </span>
                              ))}
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  )}

                  {/* SUBTITLES SHEET */}
                  {activeSheet === "subtitles" && (
                    <div className="space-y-2">
                      <button
                        type="button"
                        onClick={() => switchSubtitle("off", "Off")}
                        className={`w-full flex items-center justify-between px-4 py-2.5 rounded-2xl border text-xs font-bold transition-all ${
                          selectedSubKey === "off"
                            ? "ink-capsule-pill border-transparent text-[#fffafc] shadow-[0_8px_20px_rgba(255,77,124,0.35)]"
                            : "bg-white/[0.06] border-white/10 hover:bg-white/[0.12] text-[#fffafc]"
                        }`}
                      >
                        <span>Off</span>
                        {selectedSubKey === "off" && <Check className="w-4 h-4" />}
                      </button>

                      {embeddedSubs.map((s, idx) => {
                        const key = `emb_${idx}`;
                        return (
                          <button
                            key={key}
                            type="button"
                            onClick={() => switchSubtitle(key, s.label)}
                            className={`w-full flex items-center justify-between px-4 py-2.5 rounded-2xl border text-xs font-bold transition-all ${
                              selectedSubKey === key
                                ? "ink-capsule-pill border-transparent text-[#fffafc] shadow-[0_8px_20px_rgba(255,77,124,0.35)]"
                                : "bg-white/[0.06] border-white/10 hover:bg-white/[0.12] text-[#fffafc]"
                            }`}
                          >
                            <span>{s.label} (Embedded)</span>
                            {selectedSubKey === key && <Check className="w-4 h-4" />}
                          </button>
                        );
                      })}

                      {externalSubs.map((s, idx) => {
                        const key = `ext_${idx}`;
                        return (
                          <button
                            key={key}
                            type="button"
                            onClick={() => {
                              if (playerEngine === "wasm") setPlayerEngine("native");
                              switchSubtitle(key, s.lang || `Subtitle ${idx + 1}`);
                            }}
                            className={`w-full flex items-center justify-between px-4 py-2.5 rounded-2xl border text-xs font-bold transition-all ${
                              selectedSubKey === key
                                ? "ink-capsule-pill border-transparent text-[#fffafc] shadow-[0_8px_20px_rgba(255,77,124,0.35)]"
                                : "bg-white/[0.06] border-white/10 hover:bg-white/[0.12] text-[#fffafc]"
                            }`}
                          >
                            <span>{s.lang || `Subtitle ${idx + 1}`}</span>
                            {selectedSubKey === key && <Check className="w-4 h-4" />}
                          </button>
                        );
                      })}

                      {customSubName && (
                        <button
                          type="button"
                          onClick={() => switchSubtitle("custom", customSubName)}
                          className={`w-full flex items-center justify-between px-4 py-2.5 rounded-2xl border text-xs font-bold transition-all ${
                            selectedSubKey === "custom"
                              ? "ink-capsule-pill border-transparent text-[#fffafc] shadow-[0_8px_20px_rgba(255,77,124,0.35)]"
                              : "bg-white/[0.06] border-white/10 hover:bg-white/[0.12] text-[#fffafc]"
                          }`}
                        >
                          <span>{customSubName} (Uploaded)</span>
                          {selectedSubKey === "custom" && <Check className="w-4 h-4" />}
                        </button>
                      )}

                      <label className="flex items-center justify-center gap-2 px-4 py-3 rounded-2xl border border-dashed border-white/25 hover:border-[#ff4d7c] hover:bg-white/[0.04] cursor-pointer text-xs font-bold text-[#f7dce6] transition-all">
                        <Upload className="w-4 h-4 text-[#ff4d7c]" />
                        <span>Upload .SRT or .VTT Subtitle</span>
                        <input
                          type="file"
                          accept=".srt,.vtt"
                          onChange={handleSubtitleUpload}
                          className="hidden"
                        />
                      </label>
                    </div>
                  )}

                  {/* SETTINGS SHEET */}
                  {activeSheet === "settings" && (
                    <div className="space-y-4">
                      {/* Engine toggle */}
                      <div className="space-y-1.5">
                        <p className="text-[11px] font-bold tracking-wide text-[#f7dce6]/75">
                          Playback Engine
                        </p>
                        <div className="grid grid-cols-2 gap-2">
                          <button
                            type="button"
                            onClick={() => switchEngine("wasm")}
                            className={`px-3 py-2.5 rounded-2xl border text-left transition-all ${
                              playerEngine === "wasm"
                                ? "ink-capsule-pill border-transparent text-[#fffafc] shadow-[0_8px_20px_rgba(255,77,124,0.35)]"
                                : "bg-white/[0.06] border-white/10 hover:bg-white/[0.12] text-[#fffafc]"
                            }`}
                          >
                            <p className="text-xs font-extrabold">WASM Engine</p>
                            <p className="text-[10px] text-[#fffafc]/75">
                              MKV, Dolby &amp; Multi-Audio
                            </p>
                          </button>
                          <button
                            type="button"
                            onClick={() => switchEngine("native")}
                            className={`px-3 py-2.5 rounded-2xl border text-left transition-all ${
                              playerEngine === "native"
                                ? "ink-capsule-pill border-transparent text-[#fffafc] shadow-[0_8px_20px_rgba(255,77,124,0.35)]"
                                : "bg-white/[0.06] border-white/10 hover:bg-white/[0.12] text-[#fffafc]"
                            }`}
                          >
                            <p className="text-xs font-extrabold">Native HTML5</p>
                            <p className="text-[10px] text-[#fffafc]/75">
                              Hardware GPU, PiP &amp; .SRT
                            </p>
                          </button>
                        </div>
                      </div>

                      {/* Speed selector */}
                      <div className="space-y-1.5">
                        <p className="text-[11px] font-bold tracking-wide text-[#f7dce6]/75">
                          Playback Speed
                        </p>
                        <div className="flex flex-wrap gap-2">
                          {SPEEDS.map((sp) => (
                            <button
                              key={sp}
                              type="button"
                              onClick={() => handleSpeedChange(sp)}
                              className={`px-3.5 py-1.5 rounded-full tabular-nums text-xs font-bold border transition-all ${
                                playbackSpeed === sp
                                  ? "ink-capsule-pill border-transparent text-[#fffafc] shadow-[0_6px_16px_rgba(255,77,124,0.35)]"
                                  : "bg-white/[0.06] border-white/15 hover:bg-white/[0.12] text-[#fffafc]"
                              }`}
                            >
                              {sp}x
                            </button>
                          ))}
                        </div>
                      </div>

                      {/* Sleep Timer */}
                      <div className="space-y-1.5">
                        <p className="text-[11px] font-bold tracking-wide text-[#f7dce6]/75 flex items-center gap-1.5">
                          <Clock className="w-3.5 h-3.5 text-[#ff4d7c]" />
                          <span>Sleep Timer</span>
                        </p>
                        <div className="flex flex-wrap gap-2">
                          {[null, 15, 30, 60].map((min) => (
                            <button
                              key={String(min)}
                              type="button"
                              onClick={() => setSleepTimer(min)}
                              className={`px-3.5 py-1.5 rounded-full text-xs font-bold border transition-all ${
                                sleepTimerMinutes === min
                                  ? "ink-capsule-pill border-transparent text-[#fffafc] shadow-[0_6px_16px_rgba(255,77,124,0.35)]"
                                  : "bg-white/[0.06] border-white/15 hover:bg-white/[0.12] text-[#fffafc]"
                              }`}
                            >
                              {min === null ? "Off" : `${min}m`}
                            </button>
                          ))}
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Playing Info + Inline Quality / File Switcher Bar */}
            <div className="rounded-[24px] sm:rounded-[28px] bg-[#fffafc]/95 border border-[#1b0a12]/10 shadow-[0_14px_40px_rgba(27,10,18,0.06)] p-4 sm:p-5 flex flex-wrap items-center justify-between gap-3">
              <div className="min-w-0 flex-1 space-y-0.5">
                <p className="font-extrabold text-sm sm:text-base text-[#1b0a12] truncate">
                  {movie?.cleanTitle}
                  {currentEpisode ? ` · S${currentEpisode.season} E${currentEpisode.episode}` : ""}
                </p>
                <p className="text-xs font-medium text-[#1b0a12]/60 truncate">
                  {activeQuality.file_name}
                </p>
              </div>

              {qualities.length > 1 ? (
                <button
                  type="button"
                  onClick={() => setShowEpisodeFiles((v) => !v)}
                  className="ink-capsule-pill rounded-full px-4 py-2 text-xs font-extrabold text-[#fffafc] inline-flex items-center gap-2 shrink-0 shadow-[0_8px_22px_rgba(255,77,124,0.35)] hover:brightness-110 active:scale-[0.98] transition-all"
                  title={isSeries ? "Switch file for this episode" : "Switch video file or quality"}
                >
                  <span>{activeQuality.qualityBadge}</span>
                  {activeQuality.file_size > 0 && (
                    <span className="text-[#fffafc]/85">
                      · {formatBytes(activeQuality.file_size)}
                    </span>
                  )}
                  <ChevronDown
                    className={`w-3.5 h-3.5 transition-transform duration-200 ${
                      showEpisodeFiles ? "rotate-180" : ""
                    }`}
                  />
                </button>
              ) : (
                <div className="ink-capsule px-4 py-2 rounded-full text-xs font-extrabold text-[#fffafc] inline-flex items-center gap-1.5 shrink-0">
                  <span className="text-[#ff7aa0]">{activeQuality.qualityBadge}</span>
                  {activeQuality.file_size > 0 && (
                    <span className="text-[#fffafc]/85">
                      · {formatBytes(activeQuality.file_size)}
                    </span>
                  )}
                </div>
              )}
            </div>

            {/* Switch File List (Movies & Series when multiple files exist) */}
            {qualities.length > 1 && showEpisodeFiles && (
              <ScrollReveal>
                <section className="rounded-[28px] bg-[#fffafc]/95 border border-[#1b0a12]/10 shadow-[0_14px_40px_rgba(27,10,18,0.06)] p-5 sm:p-7 space-y-4">
                  <div className="flex items-center justify-between gap-3">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <Layers className="w-5 h-5 text-[#ff4d7c] shrink-0" />
                      <SectionHeading title="Switch File" showArrow={false} hideLine />
                    </div>
                    <span className="px-2.5 py-0.5 rounded-full bg-[#f7dce6]/80 text-[#5d3d4b] text-[11px] font-bold shrink-0">
                      {qualities.length} files
                    </span>
                  </div>

                  <div className="space-y-2.5">
                    {qualities.map((q, idx) => {
                      const isActive = idx === selectedIdx;
                      const metaParts = [
                        q.file_size > 0 ? formatBytes(q.file_size) : "",
                        q.media_info?.video_codec || "",
                      ].filter(Boolean);

                      return (
                        <button
                          key={q.id}
                          type="button"
                          data-poster-card="true"
                          onClick={() => {
                            setHasFirstFrame(false);
                            setIsBuffering(true);
                            setSelectedIdx(idx);
                            setVideoError(false);
                            setShowEpisodeFiles(false);
                            window.scrollTo({ top: 0, behavior: "smooth" });
                          }}
                          className={`group w-full text-left flex items-center justify-between gap-3.5 p-3.5 sm:p-4 rounded-2xl border transition-all duration-200 ${
                            isActive
                              ? "bg-gradient-to-r from-[#fff2f6] to-[#fffafc] border-[#ff4d7c]/45 shadow-[0_8px_24px_rgba(255,77,124,0.12)]"
                              : "bg-[#f8f1f4]/75 hover:bg-[#fffafc] border-[#1b0a12]/10 hover:border-[#ff4d7c]/35 hover:-translate-y-0.5 hover:shadow-[0_8px_22px_rgba(27,10,18,0.07)]"
                          }`}
                        >
                          <div className="space-y-1 min-w-0 flex-1">
                            <div className="flex flex-wrap items-center gap-2">
                              <span
                                className={`px-2.5 py-0.5 rounded-full text-[10px] font-extrabold text-[#fffafc] ${
                                  q.qualityBadge.includes("4K") || q.qualityBadge.includes("1080")
                                    ? "bg-[#ff4d7c]"
                                    : "bg-[#1b0a12]"
                                }`}
                              >
                                {q.qualityBadge}
                              </span>

                              {metaParts.length > 0 && (
                                <span className="text-[11px] font-bold text-[#6a4c59]">
                                  {metaParts.join(" · ")}
                                </span>
                              )}

                              {isActive && (
                                <span className="px-2 py-0.5 rounded-full bg-[#ff4d7c]/15 text-[#ff4d7c] text-[10px] font-extrabold">
                                  {videoError ? "Selected · error" : "Playing now"}
                                </span>
                              )}
                            </div>

                            <p className="text-xs sm:text-sm font-bold text-[#1b0a12] truncate group-hover:text-[#ff4d7c] transition-colors">
                              {q.file_name}
                            </p>

                            {q.audioBadges && q.audioBadges.length > 0 && (
                              <p className="text-[11px] font-semibold text-[#ff4d7c] truncate">
                                {q.audioBadges.join(" · ")}
                              </p>
                            )}
                          </div>

                          <div
                            className={`w-10 h-10 rounded-full flex items-center justify-center shrink-0 transition-all duration-200 ${
                              isActive
                                ? "bg-[#ff4d7c]/15 text-[#ff4d7c]"
                                : "ink-capsule-pill text-[#fffafc] shadow-[0_6px_18px_rgba(255,77,124,0.38)] group-hover:scale-105 group-hover:brightness-110"
                            }`}
                          >
                            {isActive ? (
                              <Check className="w-4 h-4 stroke-[2.5]" />
                            ) : (
                              <Play className="w-4 h-4 fill-current ml-0.5" />
                            )}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </section>
              </ScrollReveal>
            )}

            {/* Series Episodes Quick Switcher */}
            {seriesEpisodes.length > 1 && (
              <ScrollReveal>
                <section className="rounded-[28px] bg-[#fffafc]/95 border border-[#1b0a12]/10 shadow-[0_14px_40px_rgba(27,10,18,0.06)] p-5 sm:p-7 space-y-4">
                  <div className="flex items-center justify-between gap-3">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <Tv className="w-5 h-5 text-[#ff4d7c] shrink-0" />
                      <SectionHeading title="Episodes" showArrow={false} hideLine />
                    </div>
                    <span className="px-2.5 py-0.5 rounded-full bg-[#f7dce6]/80 text-[#5d3d4b] text-[11px] font-bold shrink-0">
                      {seriesEpisodes.length} episodes
                    </span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                    {seriesEpisodes.map((ep) => {
                      const isCurrent = ep.id === epParam;
                      const epHref = `/player/${encodeURIComponent(idStr)}?type=series&ep=${encodeURIComponent(
                        ep.id
                      )}`;
                      return (
                        <Link
                          key={ep.id}
                          data-poster-card="true"
                          href={epHref}
                          onClick={() => {
                            if (roomId && canControl) {
                              broadcastNavigate(epHref);
                            }
                          }}
                          className={`group p-3.5 sm:p-4 rounded-2xl border flex items-center justify-between gap-3 transition-all duration-200 ${
                            isCurrent
                              ? "bg-gradient-to-r from-[#fff2f6] to-[#fffafc] border-[#ff4d7c]/45 shadow-[0_8px_24px_rgba(255,77,124,0.12)]"
                              : "bg-[#f8f1f4]/75 hover:bg-[#fffafc] border-[#1b0a12]/10 hover:border-[#ff4d7c]/35 hover:-translate-y-0.5 hover:shadow-[0_8px_22px_rgba(27,10,18,0.07)]"
                          }`}
                        >
                          <div className="min-w-0 space-y-0.5">
                            <span className="text-[11px] font-extrabold text-[#ff4d7c]">
                              S{ep.season} · E{ep.episode}
                            </span>
                            <p className="text-xs sm:text-sm font-bold text-[#1b0a12] truncate group-hover:text-[#ff4d7c] transition-colors">
                              {ep.title || `Episode ${ep.episode}`}
                            </p>
                          </div>
                          <div
                            className={`w-9 h-9 rounded-full flex items-center justify-center shrink-0 transition-all duration-200 ${
                              isCurrent
                                ? "bg-[#ff4d7c]/15 text-[#ff4d7c]"
                                : "ink-capsule-pill text-[#fffafc] shadow-[0_6px_16px_rgba(255,77,124,0.35)] group-hover:scale-105 group-hover:brightness-110"
                            }`}
                          >
                            {isCurrent ? (
                              <Check className="w-4 h-4 stroke-[2.5]" />
                            ) : (
                              <Play className="w-4 h-4 fill-current ml-0.5" />
                            )}
                          </div>
                        </Link>
                      );
                    })}
                  </div>
                </section>
              </ScrollReveal>
            )}
          </>
        )}
      </main>

      {!isFullscreen && <PookieMFooter bowAnchorRef={footerBowRef} />}
    </div>
  );
}
