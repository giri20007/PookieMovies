"use client";

import React, { useState, useEffect, useMemo, useRef } from "react";
import { useParams, useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import {
  ArrowLeft,
  Play,
  Bookmark,
  Share2,
  Check,
  Film,
  Star,
  Layers,
  Tv,
  Users,
  Clapperboard,
  Download,
} from "lucide-react";
import { MovieMetadata, StreamingQualityOption } from "../types";
import { fetchMovieMetaAndStreams, fetchCatalogMovies } from "../lib/api";
import { fetchTmdbDetailMedia } from "../lib/tmdbClient";
import { browserSupportsHevc, isHevcFile } from "../lib/codecSupport";
import { ScrollProgressBar, ScrollReveal } from "./ScrollReveal";
import { TravelingBow } from "./TravelingBow";
import { PookieMHeader, PookieMFooter } from "./PookieMBrand";
import { MovieRow } from "./MovieRow";
import { SectionHeading } from "./SectionHeading";
import { useWatchRoom } from "../context/RoomContext";
import { useAuth } from "../context/AuthContext";
import { useDownloads } from "../context/DownloadContext";
import { ThemeToggle } from "../context/ThemeContext";

interface CastProfile {
  id: string | number;
  name: string;
  character?: string;
  profileUrl?: string | null;
}

function formatBytes(bytes: number): string {
  if (!bytes || bytes <= 0) return "";
  const gb = bytes / (1024 * 1024 * 1024);
  if (gb >= 1) return `${gb.toFixed(2)} GB`;
  const mb = bytes / (1024 * 1024);
  return `${mb.toFixed(0)} MB`;
}

export default function MovieDetailClient() {
  const params = useParams();
  const searchParams = useSearchParams();
  const router = useRouter();

  const idStr = decodeURIComponent((params?.id as string) || "");
  const typeParam = (searchParams.get("type") as "movie" | "series") || "movie";

  const { roomId, canControl, broadcastNavigate } = useWatchRoom();
  const { user, isSaved, toggleWatchlist, requireAuth } = useAuth();
  const { items: downloadItems, startDownload } = useDownloads();

  const heroBowRef = useRef<HTMLSpanElement>(null);
  const footerBowRef = useRef<HTMLSpanElement>(null);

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
  const [loading, setLoading] = useState(!movie);
  const [streamsLoading, setStreamsLoading] = useState(true);
  const [copiedLink, setCopiedLink] = useState(false);
  const [selectedSeason, setSelectedSeason] = useState<number>(1);
  const [relatedMovies, setRelatedMovies] = useState<MovieMetadata[]>([]);
  const [castProfiles, setCastProfiles] = useState<CastProfile[]>([]);
  const [activeCastId, setActiveCastId] = useState<string | number | null>(null);
  const [trailerVideo, setTrailerVideo] = useState<{
    key: string;
    title: string;
  } | null>(null);
  const [playingTrailer, setPlayingTrailer] = useState(false);
  const [resumePercent, setResumePercent] = useState<number>(0);
  const [hevcSupported, setHevcSupported] = useState<boolean>(true);
  useEffect(() => { setHevcSupported(browserSupportsHevc()); }, []);
  const [logoImgError, setLogoImgError] = useState(false);
  const cachedPosterFileRef = useRef<File | null>(null);
  const posterFetchPromiseRef = useRef<Promise<File | null> | null>(null);

  // Auto-changing backdrops state
  const [backdrops, setBackdrops] = useState<string[]>(() =>
    movie?.backdropUrl ? [movie.backdropUrl] : movie?.posterUrl ? [movie.posterUrl] : []
  );
  const [backdropIdx, setBackdropIdx] = useState(0);

  useEffect(() => {
    if (!idStr) return;
    let mounted = true;
    const targetType = movie?.type || typeParam;

    setStreamsLoading(true);
    fetchMovieMetaAndStreams(idStr, targetType)
      .then((res) => {
        if (!mounted) return;
        if (res.movie) {
          setMovie((prev) => {
            const nextTitle =
              res.movie?.cleanTitle && !/^untitled$/i.test(res.movie.cleanTitle.trim())
                ? res.movie.cleanTitle
                : prev?.cleanTitle && !/^untitled$/i.test(prev.cleanTitle.trim())
                ? prev.cleanTitle
                : res.movie!.cleanTitle;

            const merged: MovieMetadata = {
              ...res.movie!,
              cleanTitle: nextTitle,
              posterUrl: res.movie!.posterUrl || prev?.posterUrl || null,
              backdropUrl: res.movie!.backdropUrl || prev?.backdropUrl || null,
              logoUrl: res.movie!.logoUrl || prev?.logoUrl || null,
              overview: res.movie!.overview || prev?.overview || "",
              genres:
                res.movie!.genres?.length > 0
                  ? res.movie!.genres
                  : prev?.genres || [],
              year: res.movie!.year || prev?.year || null,
              tmdbId: res.movie!.tmdbId || prev?.tmdbId,
              imdbId: res.movie!.imdbId || prev?.imdbId,
            };

            try {
              sessionStorage.setItem(
                `tgcloud_active_movie_${idStr}`,
                JSON.stringify(merged)
              );
            } catch {}
            return merged;
          });
        }
        setQualities(res.qualities || []);
      })
      .finally(() => {
        if (mounted) {
          setLoading(false);
          setStreamsLoading(false);
        }
      });

    return () => {
      mounted = false;
    };
  }, [idStr, typeParam]);

  useEffect(() => {
    setLogoImgError(false);
  }, [movie?.logoUrl]);

  // Fetch extra backdrops from TMDB so the hero backdrop cycles automatically
  useEffect(() => {
    if (!movie) return;
    let mounted = true;

    const initialList: string[] = [];
    if (movie.backdropUrl) initialList.push(movie.backdropUrl);
    if (movie.posterUrl && !initialList.includes(movie.posterUrl) && initialList.length === 0) {
      initialList.push(movie.posterUrl);
    }
    setBackdrops(initialList);
    setBackdropIdx(0);

    async function loadBackdropsAndCast() {
      const lookupImdb =
        movie?.imdbId || (/^tt\d+$/i.test(movie?.id || "") ? movie?.id : undefined);

      setPlayingTrailer(false);
      setTrailerVideo(null);

      let foundTrailerKey: string | null = null;
      let foundTrailerTitle = "Official Trailer";

      const media = await fetchTmdbDetailMedia({
        tmdbId: movie?.tmdbId,
        imdbId: lookupImdb,
        type: movie?.type,
      });

      if (!mounted) return;

      if (media) {
        if (media.backdrops.length > 0) {
          const merged = Array.from(new Set([...initialList, ...media.backdrops])).slice(0, 8);
          setBackdrops(merged);
        }
        if (media.cast.length > 0) {
          setCastProfiles(media.cast);
        }
        if (media.trailer?.key) {
          foundTrailerKey = media.trailer.key;
          foundTrailerTitle = media.trailer.title || "Official Trailer";
        }
      }

      if (!foundTrailerKey && movie?.cleanTitle) {
        try {
          const q =
            movie.trailerQuery ||
            `${movie.cleanTitle} ${movie.year || ""} official trailer`.trim();
          const trRes = await fetch(`/api/trailer?q=${encodeURIComponent(q)}`);
          if (trRes.ok) {
            const trJson = await trRes.json();
            if (trJson?.key) {
              foundTrailerKey = trJson.key;
              foundTrailerTitle = `${movie.cleanTitle} — Trailer`;
            }
          }
        } catch {}
      }

      if (mounted && foundTrailerKey) {
        setTrailerVideo({ key: foundTrailerKey, title: foundTrailerTitle });
      }
    }

    loadBackdropsAndCast();
    return () => {
      mounted = false;
    };
  }, [movie?.id, movie?.tmdbId, movie?.imdbId, movie?.backdropUrl, movie?.type]);

  // Fetch related titles in the same primary genre
  useEffect(() => {
    if (!movie?.genres || movie.genres.length === 0) return;
    let mounted = true;
    fetchCatalogMovies({
      genre: movie.genres[0],
      type: movie.type || "movie",
      page: 1,
    })
      .then((res) => {
        if (!mounted) return;
        setRelatedMovies(res.items.filter((m) => m.id !== movie.id).slice(0, 12));
      })
      .catch(() => {});
    return () => {
      mounted = false;
    };
  }, [movie?.id, movie?.type, movie?.genres]);

  // Auto-cycle backdrops every 5s
  useEffect(() => {
    if (backdrops.length <= 1) return;
    const timer = window.setInterval(() => {
      setBackdropIdx((prev) => (prev + 1) % backdrops.length);
    }, 5000);
    return () => window.clearInterval(timer);
  }, [backdrops.length]);

  // Pre-fetch movie poster as JPEG File so native OS share sheet attaches the poster synchronously
  useEffect(() => {
    if (!movie) return;
    let active = true;
    cachedPosterFileRef.current = null;

    const rawPoster =
      movie.posterUrl ||
      movie.backdropUrl ||
      (/^tt\d+$/i.test(movie.id)
        ? `https://images.metahub.space/poster/medium/${movie.id}/img`
        : "");
    if (!rawPoster) return;

    const proxyParams = new URLSearchParams({ url: rawPoster });
    if (/^tt\d+$/i.test(movie.imdbId || movie.id)) {
      proxyParams.set("fallbackId", movie.imdbId || movie.id);
    }

    const job = fetch(`/api/share-poster?${proxyParams.toString()}`)
      .then((res) => (res.ok ? res.blob() : null))
      .then(async (blob) => {
        if (!active || !blob) return null;
        const safeSlug = (movie.cleanTitle || "movie")
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, "-")
          .replace(/^-|-$/g, "");
        let finalBlob: Blob = blob;
        // Convert webp/unusual formats to standard JPEG so Android share targets (WhatsApp/IG) always accept it
        if (!blob.type.includes("jpeg") && !blob.type.includes("jpg") && !blob.type.includes("png")) {
          try {
            const imgUrl = URL.createObjectURL(blob);
            finalBlob = await new Promise<Blob>((resolve) => {
              const img = new Image();
              img.onload = () => {
                const c = document.createElement("canvas");
                c.width = img.width || 600;
                c.height = img.height || 900;
                const ctx = c.getContext("2d");
                if (ctx) {
                  ctx.drawImage(img, 0, 0);
                  c.toBlob(
                    (jpeg) => resolve(jpeg || blob),
                    "image/jpeg",
                    0.9
                  );
                } else {
                  resolve(blob);
                }
                URL.revokeObjectURL(imgUrl);
              };
              img.onerror = () => {
                URL.revokeObjectURL(imgUrl);
                resolve(blob);
              };
              img.src = imgUrl;
            });
          } catch {}
        }
        const ext = finalBlob.type.includes("png") ? "png" : "jpg";
        const file = new File(
          [finalBlob],
          `${safeSlug || "pookiem"}-poster.${ext}`,
          { type: finalBlob.type || "image/jpeg" }
        );
        if (active) cachedPosterFileRef.current = file;
        return file;
      })
      .catch(() => null);

    posterFetchPromiseRef.current = job;
    return () => {
      active = false;
    };
  }, [movie?.id, movie?.posterUrl, movie?.backdropUrl, movie?.cleanTitle, movie?.imdbId]);

  const isBookmarked = movie ? isSaved(movie.id) : false;

  const toggleBookmark = () => {
    if (!movie) return;
    toggleWatchlist(movie);
  };

  const handleDownloadFile = (q: StreamingQualityOption) => {
    if (!movie) return;
    requireAuth("Sign in to download movies and files", () => {
      void startDownload({ movie, quality: q });
    });
  };

  const handleNativeShare = async () => {
    if (!movie || typeof window === "undefined") return;

    const shareUrl = window.location.href;
    const titlePart = movie.year
      ? `${movie.cleanTitle} (${movie.year})`
      : movie.cleanTitle;
    const ratingPart = movie.rating > 0 ? ` · ★ ${movie.rating.toFixed(1)}` : "";
    const genresPart =
      movie.genres && movie.genres.length > 0
        ? movie.genres.slice(0, 3).join(" • ")
        : "";
    const plotSnippet = movie.overview
      ? movie.overview.trim().slice(0, 115) +
        (movie.overview.trim().length > 115 ? "..." : "")
      : "";

    const inviteCaption = [
      `🎬 ${titlePart}${ratingPart}`,
      genresPart || null,
      plotSnippet ? `"${plotSnippet}"` : null,
      "🍿 Watch this with me on PookieM:",
    ]
      .filter(Boolean)
      .join("\n");
    const fullMessage = `${inviteCaption}\n${shareUrl}`;

    let posterFile = cachedPosterFileRef.current;
    if (!posterFile && posterFetchPromiseRef.current) {
      posterFile = await Promise.race([
        posterFetchPromiseRef.current,
        new Promise<null>((resolve) => setTimeout(() => resolve(null), 1200)),
      ]);
    }

    if (typeof navigator !== "undefined" && typeof navigator.share === "function") {
      try {
        if (
          posterFile &&
          typeof navigator.canShare === "function" &&
          navigator.canShare({ files: [posterFile] })
        ) {
          await navigator.share({
            title: `${movie.cleanTitle} on PookieM`,
            text: fullMessage,
            files: [posterFile],
          });
          return;
        }
        await navigator.share({
          title: `${movie.cleanTitle} on PookieM`,
          text: inviteCaption,
          url: shareUrl,
        });
        return;
      } catch (err: any) {
        if (err?.name === "AbortError") return;
      }
    }

    // Desktop / non-WebShare fallback: copy tempting full invite + link cleanly
    navigator.clipboard?.writeText(fullMessage).catch(() => {});
    setCopiedLink(true);
    setTimeout(() => setCopiedLink(false), 2000);
  };

  const seasons = useMemo(() => {
    if (!movie?.videos || movie.videos.length === 0) return [];
    const set = new Set<number>();
    for (const v of movie.videos) {
      if (typeof v.season === "number" && v.season > 0) set.add(v.season);
    }
    return Array.from(set).sort((a, b) => a - b);
  }, [movie?.videos]);

  useEffect(() => {
    if (seasons.length > 0 && !seasons.includes(selectedSeason)) {
      setSelectedSeason(seasons[0]);
    }
  }, [seasons, selectedSeason]);

  const seasonEpisodes = useMemo(() => {
    if (!movie?.videos) return [];
    return movie.videos
      .filter((v) => v.season === selectedSeason)
      .sort((a, b) => (a.episode || 0) - (b.episode || 0));
  }, [movie?.videos, selectedSeason]);

  // Read saved watch progress for Resume CTA
  useEffect(() => {
    if (!movie?.id || typeof window === "undefined") return;
    try {
      const list = JSON.parse(localStorage.getItem("tgstream_watch_progress") || "[]");
      const saved = Array.isArray(list) ? list.find((p: any) => p.id === movie.id) : null;
      if (saved && saved.currentTime > 15 && saved.progressPercent < 95) {
        setResumePercent(Math.max(1, Math.min(95, Number(saved.progressPercent) || 0)));
      } else {
        setResumePercent(0);
      }
    } catch {
      setResumePercent(0);
    }
  }, [movie?.id]);

  // Smart default file selector honoring user's quality & audio language preferences
  const bestQualityIndex = useMemo(() => {
    if (!qualities || qualities.length === 0) return 0;
    const prefQuality = user?.preferences?.defaultQuality || "auto";
    const prefLangs = (user?.preferences?.preferredLanguages || []).map((l) =>
      l.toLowerCase()
    );

    let bestIdx = 0;
    let bestScore = -1;

    qualities.forEach((q, idx) => {
      let score = 0;
      const badge = (q.qualityBadge || "").toUpperCase();
      const sizeGb = (q.file_size || 0) / (1024 * 1024 * 1024);
      const audText = `${(q.audioBadges || []).join(" ")} ${q.file_name || ""}`.toLowerCase();

      // Match preferred audio language (e.g. Tamil, Hindi, English)
      if (prefLangs.some((lang) => audText.includes(lang))) {
        score += 50;
      }

      // Match preferred resolution
      if (prefQuality === "1080p") {
        if (badge.includes("1080")) score += 40;
        else if (badge.includes("720")) score += 20;
        else if (badge.includes("4K") || badge.includes("2160")) score += 10;
      } else if (prefQuality === "720p") {
        if (badge.includes("720")) score += 40;
        else if (badge.includes("1080")) score += 20;
      } else {
        // Auto: smooth 1080p under ~6GB first, avoiding giant 20GB+ remuxes unless no choice
        if (badge.includes("1080") && (sizeGb === 0 || sizeGb <= 6)) score += 38;
        else if (badge.includes("720") && (sizeGb === 0 || sizeGb <= 3.5)) score += 32;
        else if (badge.includes("1080")) score += 25;
        else if (badge.includes("4K") || badge.includes("2160")) score += sizeGb <= 10 ? 22 : 12;
        else score += 15;
      }

      // HEVC/H.265 cannot play in many browsers: never recommend it there
      // when an H.264 file exists. If every file is HEVC it still wins among
      // themselves, and the player shows a clear warning before play.
      if (!hevcSupported && isHevcFile(q)) score -= 1000;

      // Slight tiebreaker for earlier sorted stream
      score += Math.max(0, 5 - idx * 0.1);

      if (score > bestScore) {
        bestScore = score;
        bestIdx = idx;
      }
    });

    return bestIdx;
  }, [qualities, hevcSupported, user?.preferences?.defaultQuality, user?.preferences?.preferredLanguages]);

  if (loading && !movie) {
    return (
      <div className="min-h-screen flex items-center justify-center p-6">
        <div className="grab-card p-8 text-center space-y-3 max-w-sm w-full">
          <div className="w-10 h-10 rounded-full border-4 border-[#1b0a12] border-t-[#ff4d7c] animate-spin mx-auto" />
          <p className="font-mono text-xs font-bold uppercase tracking-wider text-[#1b0a12]/70">
            Loading...
          </p>
        </div>
      </div>
    );
  }

  if (!movie) {
    return (
      <div className="min-h-screen flex items-center justify-center p-6">
        <div className="grab-card p-8 text-center space-y-4 max-w-md w-full">
          <Film className="w-12 h-12 text-[#ff4d7c] mx-auto" />
          <h1 className="text-xl font-bold text-[#1b0a12]">Title not found</h1>
          <button
            type="button"
            onClick={() => router.push("/")}
            className="grab-btn-hot px-6 py-2.5 text-sm font-bold"
          >
            Back Home
          </button>
        </div>
      </div>
    );
  }

  const pickedQuality = qualities[bestQualityIndex] || qualities[0] || null;
  const primaryStreamUrl =
    movie.type === "series" && seasonEpisodes.length > 0
      ? `/player/${encodeURIComponent(movie.id)}?type=series&ep=${encodeURIComponent(
          seasonEpisodes[0].id
        )}`
      : `/player/${encodeURIComponent(movie.id)}?type=${movie.type}&q=${bestQualityIndex}`;

  const topQualityBadge = pickedQuality?.qualityBadge || movie.resolutionBadge;

  return (
    <div className="min-h-screen text-[#1b0a12] pb-20 flex flex-col">
      <ScrollProgressBar />

      {/* Traveling Butterfly Bow across Post Page */}
      <TravelingBow
        heroAnchorRef={heroBowRef}
        footerAnchorRef={footerBowRef}
        active={Boolean(movie)}
      />

      {/* Refined Dark Ink Capsule Header */}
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

          <span className="ink-capsule-pill px-3 py-1 rounded-full text-[#fffafc] font-mono text-[11px] font-bold uppercase tracking-wider truncate max-w-[130px] sm:max-w-[200px]">
            {movie.type === "series" ? "Series" : "Movie"}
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

      {/* Centered Letter-Spawning PookieM Header */}
      <div className="px-4 sm:px-8 pt-20 sm:pt-24">
        <PookieMHeader bowAnchorRef={heroBowRef} />
      </div>

      <main className="max-w-7xl mx-auto w-full px-4 sm:px-8 space-y-8 flex-1">
        {/* Expanded Showcase Hero with Auto-Changing Backdrops */}
        <section className="poster-unfold relative rounded-[28px] border-2 border-[#1b0a12] bg-[#1b0a12] shadow-grab-lg overflow-hidden">
          <div className="relative min-h-[56vh] sm:min-h-[66vh] lg:min-h-[72vh] flex flex-col justify-between p-5 sm:p-10">
            {/* Auto-crossfading Backdrops */}
            <div className="absolute inset-0">
              {backdrops.map((src, idx) => {
                const isActive = idx === backdropIdx;
                return (
                  <img
                    key={src}
                    src={src}
                    alt={movie.cleanTitle}
                    className={`absolute inset-0 w-full h-full object-cover object-center transition-all duration-1000 ease-out ${
                      isActive ? "opacity-90 scale-105" : "opacity-0 scale-100"
                    }`}
                    loading={idx === 0 ? "eager" : "lazy"}
                  />
                );
              })}
              {/* Clean bottom-weighted gradient so the upper backdrop art breathes */}
              <div className="absolute inset-0 bg-gradient-to-t from-[#1b0a12] via-[#1b0a12]/40 to-transparent" />
              <div className="absolute bottom-0 left-0 right-0 h-56 bg-gradient-to-t from-[#1b0a12] via-[#1b0a12]/90 to-transparent" />
            </div>

            {/* Top Symbol-Only Action Row inside Backdrop */}
            <div className="relative z-10 flex items-center justify-between gap-3">
              <button
                type="button"
                onClick={() => router.back()}
                aria-label="Back"
                className="relative w-10 h-10 rounded-full bg-[#1b0a12]/55 backdrop-blur-md border border-white/20 text-[#fffafc] hover:bg-[#1b0a12]/80 hover:border-white/35 active:scale-90 shadow-[0_8px_24px_rgba(27,10,18,0.4)] flex items-center justify-center transition-all cursor-pointer group"
              >
                <span className="pointer-events-none absolute inset-x-2.5 top-0 h-[1px] bg-gradient-to-r from-transparent via-white/35 to-transparent" />
                <ArrowLeft className="w-4 h-4 transition-transform duration-200 group-hover:-translate-x-0.5" />
              </button>

              <div className="relative flex items-center gap-1 p-1 rounded-full bg-[#1b0a12]/55 backdrop-blur-md border border-white/20 shadow-[0_8px_24px_rgba(27,10,18,0.4)]">
                <span className="pointer-events-none absolute inset-x-4 top-0 h-[1px] bg-gradient-to-r from-transparent via-white/35 to-transparent" />
                <button
                  type="button"
                  onClick={toggleBookmark}
                  aria-label={isBookmarked ? "Remove from Saved" : "Save"}
                  className={`w-9 h-9 rounded-full flex items-center justify-center transition-all duration-200 active:scale-90 cursor-pointer ${
                    isBookmarked
                      ? "ink-capsule-pill text-[#fffafc] scale-105"
                      : "text-[#fffafc]/85 hover:text-[#fffafc] hover:bg-white/12"
                  }`}
                >
                  <Bookmark
                    className={`w-4 h-4 transition-transform duration-200 ${
                      isBookmarked ? "fill-current scale-110" : ""
                    }`}
                  />
                </button>

                <div className="w-[1px] h-4 bg-white/18" />

                <button
                  type="button"
                  onClick={handleNativeShare}
                  aria-label={copiedLink ? "Invite copied" : "Share movie"}
                  className={`w-9 h-9 rounded-full flex items-center justify-center transition-all duration-200 active:scale-90 cursor-pointer ${
                    copiedLink
                      ? "ink-capsule-pill text-[#fffafc] scale-105"
                      : "text-[#fffafc]/85 hover:text-[#fffafc] hover:bg-white/12"
                  }`}
                >
                  {copiedLink ? (
                    <Check className="w-4 h-4 stroke-[2.6]" />
                  ) : (
                    <Share2 className="w-4 h-4" />
                  )}
                </button>
              </div>
            </div>

            {/* Bottom Poster + Info Content */}
            <div className="relative z-10 flex flex-col md:flex-row md:items-end justify-between gap-6 pt-28 sm:pt-36">
              <div className="flex flex-col md:flex-row md:items-end gap-6 flex-1">
                {movie.posterUrl && (
                  <div
                    data-poster-card="true"
                    className="hidden md:block w-44 aspect-[2/3] rounded-[18px] overflow-hidden border-2 border-[#fffafc] shadow-2xl shrink-0"
                  >
                    <img
                      src={movie.posterUrl}
                      alt={movie.cleanTitle}
                      className="w-full h-full object-cover"
                    />
                  </div>
                )}

                <div className="space-y-3 flex-1">
                  {movie.logoUrl && !logoImgError ? (
                    <img
                      src={movie.logoUrl}
                      alt={movie.cleanTitle}
                      referrerPolicy="no-referrer"
                      onLoad={(e) => {
                        if (e.currentTarget.naturalWidth < 16 || e.currentTarget.naturalHeight < 8) {
                          setLogoImgError(true);
                        }
                      }}
                      onError={() => setLogoImgError(true)}
                      className="max-h-20 sm:max-h-24 w-auto h-auto object-contain drop-shadow-xl"
                    />
                  ) : (
                    <h1 className="font-display text-4xl sm:text-6xl text-[#fffafc] uppercase leading-none tracking-wide">
                      {movie.cleanTitle}
                    </h1>
                  )}

                  {/* Clean Cinema Metadata Line */}
                  <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs sm:text-sm font-semibold text-[#fffafc]/90">
                    {movie.rating > 0 && (
                      <span className="inline-flex items-center gap-1 text-[#ffd166] font-bold">
                        <Star className="w-3.5 h-3.5 fill-[#ffd166]" />
                        {movie.rating.toFixed(1)}
                      </span>
                    )}
                    {movie.year && (
                      <>
                        {movie.rating > 0 && <span className="text-white/35">&middot;</span>}
                        <span>{movie.year}</span>
                      </>
                    )}
                    {movie.runtimeFormatted && (
                      <>
                        {(movie.rating > 0 || movie.year) && (
                          <span className="text-white/35">&middot;</span>
                        )}
                        <span>{movie.runtimeFormatted}</span>
                      </>
                    )}
                    {topQualityBadge && (
                      <>
                        {(movie.rating > 0 || movie.year || movie.runtimeFormatted) && (
                          <span className="text-white/35">&middot;</span>
                        )}
                        <span className="px-2 py-0.5 rounded-md bg-[#ff4d7c]/24 border border-[#ff4d7c]/50 text-[#ff9bb5] text-[11px] font-bold">
                          {topQualityBadge}
                        </span>
                      </>
                    )}
                  </div>

                  {movie.genres.length > 0 && (
                    <p className="text-xs sm:text-[13px] font-medium text-[#f7dce6]/75 tracking-wide">
                      {movie.genres.slice(0, 4).join("  ·  ")}
                    </p>
                  )}

                  {movie.overview && (
                    <p className="text-xs sm:text-sm text-[#fffafc]/85 max-w-2xl leading-relaxed line-clamp-3">
                      {movie.overview}
                    </p>
                  )}

                  <div className="pt-3 flex justify-center md:justify-end">
                    {!streamsLoading &&
                    ((movie.type === "movie" && qualities.length === 0) ||
                      (movie.type === "series" && seasonEpisodes.length === 0)) ? (
                      <a
                        href="#files-section"
                        className="rounded-full px-7 py-3 text-sm font-bold text-[#f7dce6]/85 bg-[#fffafc]/12 backdrop-blur-md border border-white/20 inline-flex items-center gap-2 hover:bg-[#fffafc]/20 transition-all"
                      >
                        <Film className="w-4 h-4 text-[#ff7aa0] shrink-0" />
                        <span>Files Not Available</span>
                      </a>
                    ) : (
                      <Link
                        href={primaryStreamUrl}
                        onClick={() => {
                          if (roomId && canControl) broadcastNavigate(primaryStreamUrl);
                        }}
                        className="relative overflow-hidden ink-capsule-pill rounded-full px-8 py-3 text-sm font-extrabold text-[#fffafc] inline-flex items-center gap-2 hover:brightness-110 active:scale-[0.98] transition-all shadow-[0_12px_30px_rgba(255,77,124,0.45)]"
                      >
                        <Play className="w-4 h-4 fill-current shrink-0" />
                        <span>
                          {resumePercent > 0
                            ? "Resume"
                            : movie.type === "series"
                            ? "Watch Episode 1"
                            : "Play Now"}
                        </span>
                        {resumePercent > 0 && (
                          <span
                            aria-hidden="true"
                            className="absolute left-0 bottom-0 h-[3px] bg-white/85 rounded-full"
                            style={{ width: `${resumePercent}%` }}
                          />
                        )}
                      </Link>
                    )}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Series Episodes Section */}
        {movie.type === "series" && seasons.length > 0 && (
          <section className="grab-card p-5 sm:p-7 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <Tv className="w-5 h-5 text-[#ff4d7c]" />
                <h2 className="text-xl font-bold text-[#1b0a12]">Episodes</h2>
              </div>

              <div className="flex flex-wrap gap-2">
                {seasons.map((s) => (
                  <button
                    key={s}
                    type="button"
                    onClick={() => setSelectedSeason(s)}
                    className={`px-3.5 py-1.5 rounded-full font-mono text-xs font-bold border-2 border-[#1b0a12] transition-all ${
                      selectedSeason === s
                        ? "bg-[#ff4d7c] text-[#fffafc]"
                        : "bg-[#fffafc] text-[#1b0a12] hover:bg-[#fcebf1]"
                    }`}
                  >
                    Season {s}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
              {seasonEpisodes.map((ep) => {
                const epHref = `/player/${encodeURIComponent(movie.id)}?type=series&ep=${encodeURIComponent(
                  ep.id
                )}`;
                return (
                <Link
                  key={ep.id}
                  data-poster-card="true"
                  href={epHref}
                  onClick={() => {
                    if (roomId && canControl) broadcastNavigate(epHref);
                  }}
                  className="group p-4 rounded-2xl border-2 border-[#1b0a12] bg-[#fcebf1]/60 hover:bg-[#fffafc] transition-all hover:-translate-y-1 shadow-[0_3px_0_#1b0a12] flex items-center justify-between gap-3"
                >
                  <div className="min-w-0">
                    <span className="font-mono text-[10px] font-bold uppercase text-[#ff4d7c]">
                      S{ep.season} · E{ep.episode}
                    </span>
                    <h3 className="font-bold text-sm text-[#1b0a12] truncate">
                      {ep.title || `Episode ${ep.episode}`}
                    </h3>
                  </div>
                  <div className="w-9 h-9 rounded-full ink-capsule-pill text-[#fffafc] flex items-center justify-center shrink-0 transition-transform duration-200 group-hover:scale-105 shadow-[0_6px_16px_rgba(255,77,124,0.35)]">
                    <Play className="w-4 h-4 fill-current ml-0.5" />
                  </div>
                </Link>
                );
              })}
            </div>
          </section>
        )}

        {/* Series Episodes Missing Fallback */}
        {movie.type === "series" && !streamsLoading && seasons.length === 0 && (
          <section
            id="files-section"
            className="rounded-[28px] bg-[#fffafc]/95 border border-[#1b0a12]/10 shadow-[0_14px_40px_rgba(27,10,18,0.06)] p-5 sm:p-7 space-y-4"
          >
            <div className="flex items-center gap-2.5">
              <Tv className="w-5 h-5 text-[#ff4d7c] shrink-0" />
              <SectionHeading title="Episodes" showArrow={false} hideLine />
            </div>
            <div className="rounded-2xl bg-[#f8f1f4]/80 border border-[#1b0a12]/10 p-6 text-center space-y-3">
              <p className="text-sm sm:text-base font-extrabold text-[#1b0a12]">
                Files not available
              </p>
              <p className="text-xs sm:text-sm text-[#1b0a12]/65 max-w-md mx-auto leading-relaxed">
                No episode files are indexed from our sources for this series yet. It may still be airing, awaiting upload, or temporarily removed.
              </p>
              <div className="pt-1 flex items-center justify-center gap-2.5">
                <Link
                  href="/search"
                  className="ink-capsule-pill rounded-full px-5 py-2 text-xs font-extrabold text-[#fffafc]"
                >
                  Search Another Title
                </Link>
                <Link
                  href="/"
                  className="rounded-full px-5 py-2 text-xs font-bold text-[#1b0a12] bg-[#fffafc] border border-[#1b0a12]/15 hover:border-[#ff4d7c]/40 transition-colors"
                >
                  Back Home
                </Link>
              </div>
            </div>
          </section>
        )}

        {/* Sorted Files List: Clean Hierarchy + Right-Aligned Circular Ink Play Button */}
        {movie.type === "movie" && (
          <section
            id="files-section"
            className="rounded-[28px] bg-[#fffafc]/95 border border-[#1b0a12]/10 shadow-[0_14px_40px_rgba(27,10,18,0.06)] p-5 sm:p-7 space-y-4"
          >
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5 min-w-0">
                <Layers className="w-5 h-5 text-[#ff4d7c] shrink-0" />
                <SectionHeading title="Files" showArrow={false} hideLine />
              </div>
              {!streamsLoading && qualities.length > 0 && (
                <span className="px-2.5 py-0.5 rounded-full bg-[#f7dce6]/80 text-[#5d3d4b] text-[11px] font-bold shrink-0">
                  {qualities.length} {qualities.length === 1 ? "file" : "files"}
                </span>
              )}
            </div>

            {streamsLoading ? (
              <div className="space-y-3">
                {[1, 2, 3].map((i) => (
                  <div
                    key={i}
                    className="h-18 rounded-2xl bg-[#f5eef1] animate-pulse"
                  />
                ))}
              </div>
            ) : qualities.length === 0 ? (
              <div className="rounded-2xl bg-[#f8f1f4]/80 border border-[#1b0a12]/10 p-6 text-center space-y-3">
                <p className="text-sm sm:text-base font-extrabold text-[#1b0a12]">
                  Files not available
                </p>
                <p className="text-xs sm:text-sm text-[#1b0a12]/65 max-w-md mx-auto leading-relaxed">
                  No playable stream files are available for this title right now. It may still be in theaters, awaiting digital release, or not uploaded to our servers yet.
                </p>
                <div className="pt-1 flex items-center justify-center gap-2.5">
                  <Link
                    href="/search"
                    className="ink-capsule-pill rounded-full px-5 py-2 text-xs font-extrabold text-[#fffafc]"
                  >
                    Search Another Title
                  </Link>
                  <Link
                    href="/"
                    className="rounded-full px-5 py-2 text-xs font-bold text-[#1b0a12] bg-[#fffafc] border border-[#1b0a12]/15 hover:border-[#ff4d7c]/40 transition-colors"
                  >
                    Back Home
                  </Link>
                </div>
              </div>
            ) : (
              <div className="space-y-2.5">
                {qualities.map((q, idx) => {
                  const fileHref = `/player/${encodeURIComponent(movie.id)}?type=${movie.type}&q=${idx}`;
                  const isBestPick = idx === bestQualityIndex;
                  const metaParts = [
                    q.file_size > 0 ? formatBytes(q.file_size) : "",
                    q.media_info?.video_codec || "",
                  ].filter(Boolean);

                  const activeDl = downloadItems.find(
                    (d) =>
                      d.streamUrl === q.streamUrl &&
                      (d.status === "preparing" || d.status === "downloading")
                  );
                  const activePct =
                    activeDl && activeDl.totalBytes > 0
                      ? Math.min(99, Math.round((activeDl.receivedBytes / activeDl.totalBytes) * 100))
                      : null;

                  return (
                    <div
                      key={q.id}
                      data-poster-card="true"
                      className={`group flex items-center justify-between gap-2.5 sm:gap-3.5 p-3 sm:p-4 rounded-2xl border transition-all duration-200 hover:-translate-y-0.5 ${
                        isBestPick
                          ? "bg-gradient-to-r from-[#fff2f6] to-[#fffafc] border-[#ff4d7c]/40 shadow-[0_8px_24px_rgba(255,77,124,0.12)]"
                          : "bg-[#f8f1f4]/75 hover:bg-[#fffafc] border-[#1b0a12]/10 hover:border-[#ff4d7c]/35 hover:shadow-[0_8px_22px_rgba(27,10,18,0.07)]"
                      }`}
                    >
                      <Link
                        href={fileHref}
                        onClick={() => {
                          if (roomId && canControl) broadcastNavigate(fileHref);
                        }}
                        className="min-w-0 flex-1 space-y-1 block"
                      >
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

                          {(q.formatTags || []).map((tag) => (
                            <span
                              key={tag}
                              className="px-2 py-0.5 rounded-full bg-[#ffe3ec] border border-[#ff4d7c]/35 text-[#c2184f] text-[10px] font-extrabold"
                            >
                              {tag}
                            </span>
                          ))}

                          {metaParts.length > 0 && (
                            <span className="text-[11px] font-bold text-[#6a4c59]">
                              {metaParts.join(" · ")}
                            </span>
                          )}

                          {isBestPick && (
                            <span className="px-2 py-0.5 rounded-full bg-[#1b0a12]/8 text-[#1b0a12] text-[10px] font-extrabold">
                              Recommended
                            </span>
                          )}
                          {!hevcSupported && isHevcFile(q) && (
                            <span className="px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 text-[10px] font-extrabold">
                              HEVC · may not play in this browser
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
                      </Link>

                      <div className="flex items-center gap-2 shrink-0">
                        {activeDl ? (
                          <Link
                            href="/?tab=downloads"
                            title="View download progress"
                            aria-label="View download progress"
                            className="w-9 h-9 sm:w-10 sm:h-10 rounded-full bg-[#1b0a12] text-[#fffafc] border border-[#ff4d7c]/60 flex items-center justify-center shadow-sm tabular-nums text-[10px] font-extrabold"
                          >
                            {activePct !== null ? `${activePct}%` : "..."}
                          </Link>
                        ) : (
                          <button
                            type="button"
                            onClick={() => handleDownloadFile(q)}
                            title={user ? `Download ${q.file_name}` : "Sign in to download"}
                            aria-label={`Download ${q.file_name}`}
                            className="w-9 h-9 sm:w-10 sm:h-10 rounded-full bg-[#fffafc] hover:bg-[#1b0a12] text-[#1b0a12] hover:text-[#fffafc] border border-[#1b0a12]/15 flex items-center justify-center shadow-sm active:scale-90 transition-all cursor-pointer"
                          >
                            <Download className="w-4 h-4" />
                          </button>
                        )}

                        <Link
                          href={fileHref}
                          onClick={() => {
                            if (roomId && canControl) broadcastNavigate(fileHref);
                          }}
                          aria-label={`Play ${q.file_name}`}
                          className="relative w-9 h-9 sm:w-11 sm:h-11 rounded-full ink-capsule-pill text-[#fffafc] shadow-[0_6px_18px_rgba(255,77,124,0.38)] flex items-center justify-center shrink-0 transition-all duration-200 hover:scale-105 hover:brightness-110 active:scale-95"
                        >
                          <Play className="w-4 h-4 fill-current ml-0.5" />
                        </Link>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        )}

        {/* Cast Portraits & Character Strip */}
        {(castProfiles.length > 0 || (movie.cast && movie.cast.length > 0)) && (
          <ScrollReveal>
            <section className="rounded-[28px] bg-[#fffafc]/95 border border-[#1b0a12]/10 shadow-[0_14px_40px_rgba(27,10,18,0.06)] p-5 sm:p-7 space-y-4">
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <Users className="w-5 h-5 text-[#ff4d7c] shrink-0" />
                  <SectionHeading title="Cast" showArrow={false} hideLine />
                </div>
                {activeCastId !== null && (() => {
                  const list =
                    castProfiles.length > 0
                      ? castProfiles
                      : (movie.cast || []).map((name) => ({ id: name, name } as CastProfile));
                  const picked = list.find((c) => c.id === activeCastId);
                  if (!picked) return null;
                  return (
                    <span className="px-3 py-1 rounded-full bg-[#1b0a12] text-[#fffafc] text-[11px] font-bold truncate max-w-[55%]">
                      {picked.name}
                      {picked.character ? ` as ${picked.character}` : ""}
                    </span>
                  );
                })()}
              </div>

              <div
                className="flex gap-3.5 sm:gap-4 overflow-x-auto scrollbar-none pb-2 pt-1 -mx-2 px-2"
                style={{ scrollbarWidth: "none", msOverflowStyle: "none" }}
              >
                {(castProfiles.length > 0
                  ? castProfiles
                  : (movie.cast || []).map((name) => ({
                      id: name,
                      name,
                      character: undefined,
                      profileUrl: null,
                    }))
                ).map((actor, idx) => {
                  const isActive = activeCastId === actor.id;
                  const initials = actor.name
                    .split(" ")
                    .map((w) => w[0])
                    .join("")
                    .slice(0, 2)
                    .toUpperCase();

                  return (
                    <button
                      key={actor.id}
                      type="button"
                      onClick={() =>
                        setActiveCastId((prev) =>
                          prev === actor.id ? null : actor.id
                        )
                      }
                      style={{ animationDelay: `${Math.min(idx * 35, 420)}ms` }}
                      className="onb-chip-in group w-[96px] sm:w-[112px] shrink-0 flex flex-col items-center text-center cursor-pointer focus:outline-none"
                    >
                      <div
                        className={`relative w-20 h-20 sm:w-24 sm:h-24 rounded-full p-[3px] transition-all duration-300 ${
                          isActive
                            ? "bg-gradient-to-tr from-[#ff4d7c] to-[#ffd166] scale-105 shadow-[0_10px_24px_rgba(255,77,124,0.35)]"
                            : "bg-gradient-to-tr from-[#ff4d7c]/75 via-[#ff85a8]/55 to-[#1b0a12]/35 group-hover:scale-105 group-hover:shadow-[0_10px_24px_rgba(255,77,124,0.25)] shadow-[0_6px_16px_rgba(27,10,18,0.12)]"
                        }`}
                      >
                        <div className="w-full h-full rounded-full overflow-hidden bg-[#1b0a12] ring-2 ring-[#fffafc] flex items-center justify-center">
                          {actor.profileUrl ? (
                            <img
                              src={actor.profileUrl}
                              alt={actor.name}
                              loading="lazy"
                              className="w-full h-full object-cover object-top transition-transform duration-500 group-hover:scale-110"
                            />
                          ) : (
                            <span className="font-display text-xl tracking-wide text-[#fffafc]">
                              {initials || "?"}
                            </span>
                          )}
                        </div>
                      </div>

                      <span
                        className={`mt-2 text-xs font-extrabold leading-tight line-clamp-1 transition-colors ${
                          isActive
                            ? "text-[#ff4d7c]"
                            : "text-[#1b0a12] group-hover:text-[#ff4d7c]"
                        }`}
                      >
                        {actor.name}
                      </span>

                      {actor.character && (
                        <span className="mt-0.5 text-[10px] sm:text-[11px] font-medium text-[#6a4c59] line-clamp-1">
                          {actor.character}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            </section>
          </ScrollReveal>
        )}

        {/* Official Trailer Section below Cast */}
        {trailerVideo && (
          <ScrollReveal>
            <section className="rounded-[28px] bg-[#fffafc]/95 border border-[#1b0a12]/10 shadow-[0_14px_40px_rgba(27,10,18,0.06)] p-5 sm:p-7 space-y-4">
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-2.5 min-w-0">
                  <Clapperboard className="w-5 h-5 text-[#ff4d7c] shrink-0" />
                  <SectionHeading title="Trailer" showArrow={false} hideLine />
                </div>
                <span className="px-2.5 py-0.5 rounded-full bg-[#f7dce6]/80 text-[#5d3d4b] text-[11px] font-bold shrink-0">
                  Preview
                </span>
              </div>

              <div className="relative aspect-video w-full rounded-[20px] overflow-hidden bg-[#1b0a12] shadow-[0_14px_34px_rgba(27,10,18,0.22)]">
                {playingTrailer ? (
                  <iframe
                    src={`https://www.youtube.com/embed/${encodeURIComponent(
                      trailerVideo.key
                    )}?autoplay=1&rel=0&modestbranding=1`}
                    title={trailerVideo.title}
                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; fullscreen"
                    allowFullScreen
                    className="absolute inset-0 w-full h-full border-0"
                  />
                ) : (
                  <button
                    type="button"
                    onClick={() => setPlayingTrailer(true)}
                    className="group relative w-full h-full flex items-center justify-center cursor-pointer focus:outline-none"
                    aria-label={`Play ${trailerVideo.title}`}
                  >
                    <img
                      src={`https://i.ytimg.com/vi/${encodeURIComponent(
                        trailerVideo.key
                      )}/hqdefault.jpg`}
                      alt={trailerVideo.title}
                      loading="lazy"
                      className="absolute inset-0 w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-[#1b0a12]/90 via-[#1b0a12]/25 to-transparent" />

                    <div className="relative z-10 w-16 h-16 sm:w-20 sm:h-20 rounded-full ink-capsule-pill text-[#fffafc] flex items-center justify-center shadow-[0_12px_32px_rgba(255,77,124,0.55)] transition-transform duration-300 group-hover:scale-110">
                      <Play className="w-7 h-7 sm:w-8 sm:h-8 fill-current ml-1" />
                    </div>

                    <div className="absolute bottom-3.5 left-4 right-4 z-10 text-left">
                      <p className="text-xs sm:text-sm font-extrabold text-[#fffafc] truncate">
                        {trailerVideo.title}
                      </p>
                      <p className="text-[11px] font-medium text-[#f7dce6]/75">
                        Tap to play trailer
                      </p>
                    </div>
                  </button>
                )}
              </div>
            </section>
          </ScrollReveal>
        )}
      </main>

      {/* Related Titles Row */}
      {relatedMovies.length > 0 && (
        <ScrollReveal>
          <div className="mt-4">
            <MovieRow
              title={`More ${movie.genres[0]}`}
              movies={relatedMovies}
            />
          </div>
        </ScrollReveal>
      )}

      {/* Large Centered PookieM Footer (Butterfly landing anchor) */}
      <PookieMFooter bowAnchorRef={footerBowRef} />
    </div>
  );
}
