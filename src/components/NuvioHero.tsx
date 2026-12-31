"use client";

import React, { useState, useEffect, useRef, useCallback } from "react";
import Link from "next/link";
import { Check, ChevronLeft, ChevronRight, Play, Plus, Star } from "lucide-react";
import { MovieMetadata } from "../types";
import { PookieMHeader } from "./PookieMBrand";
import { useWatchRoom } from "../context/RoomContext";
import { fetchTmdbLogoUrl } from "../lib/tmdbClient";
import { useAuth } from "../context/AuthContext";

interface NuvioHeroProps {
  movies: MovieMetadata[];
  bowAnchorRef?: React.RefObject<HTMLSpanElement>;
}

export function NuvioHero({ movies, bowAnchorRef }: NuvioHeroProps) {
  const { roomId, isHost, partnerName, sharedFeed, updateSharedFeed } = useWatchRoom();
  const { isSaved, toggleWatchlist } = useAuth();
  const [currentIndex, setCurrentIndex] = useState(0);
  const touchStartX = useRef<number | null>(null);
  const touchEndX = useRef<number | null>(null);
  const timerRef = useRef<NodeJS.Timeout | null>(null);
  const failedLogoUrlsRef = useRef<Set<string>>(new Set());

  // TMDB PNG Logos Cache Map
  const [logoMap, setLogoMap] = useState<Record<string, string>>(() => {
    if (typeof window !== "undefined") {
      try {
        const cached = sessionStorage.getItem("tgcloud_hero_logos");
        if (cached) return JSON.parse(cached);
      } catch {}
    }
    return {};
  });

  const heroList = (movies || []).slice(0, 6);
  const totalSlides = heroList.length;
  const heroIdsKey = heroList.map((m) => m.id).join(",");
  const activeSlideIndex = roomId
    ? ((sharedFeed.heroIndex || 0) % Math.max(1, totalSlides) + totalSlides) % Math.max(1, totalSlides)
    : currentIndex;
  const activeSlideIndexRef = useRef(activeSlideIndex);
  activeSlideIndexRef.current = activeSlideIndex;

  const fetchTmdbLogoForMovie = useCallback(async (m: MovieMetadata): Promise<string | null> => {
    const url = await fetchTmdbLogoUrl({
      tmdbId: m.tmdbId,
      imdbId: m.imdbId || (/^tt\d+$/i.test(m.id) ? m.id : null),
      type: m.type,
    });
    if (url && !failedLogoUrlsRef.current.has(url)) return url;
    return null;
  }, []);

  // Resolve official PNG title logos with broken-URL eviction + TMDB movie/TV fallback
  useEffect(() => {
    if (!heroList || heroList.length === 0) return;

    let isMounted = true;
    const newLogos: Record<string, string> = { ...logoMap };
    let updated = false;

    for (const m of heroList) {
      const existing = newLogos[m.id];
      if (existing && failedLogoUrlsRef.current.has(existing)) {
        delete newLogos[m.id];
        updated = true;
      }
      if (!newLogos[m.id]) {
        if (m.logoUrl && !failedLogoUrlsRef.current.has(m.logoUrl)) {
          newLogos[m.id] = m.logoUrl;
          updated = true;
        } else {
          const imdbLookup = m.imdbId || (/^tt\d+$/i.test(m.id) ? m.id : "");
          if (imdbLookup) {
            const metahubUrl = `https://images.metahub.space/logo/medium/${imdbLookup}/img`;
            if (!failedLogoUrlsRef.current.has(metahubUrl)) {
              newLogos[m.id] = metahubUrl;
              updated = true;
            }
          }
        }
      }
    }

    if (updated) {
      setLogoMap(newLogos);
      try {
        sessionStorage.setItem("tgcloud_hero_logos", JSON.stringify(newLogos));
      } catch {}
    }

    const missing = heroList.filter((m) => !newLogos[m.id]);
    if (missing.length === 0) return;

    Promise.all(
      missing.map(async (m) => {
        const tmdbLogo = await fetchTmdbLogoForMovie(m);
        if (tmdbLogo) {
          newLogos[m.id] = tmdbLogo;
          updated = true;
        }
      })
    ).then(() => {
      if (isMounted && updated) {
        setLogoMap({ ...newLogos });
        try {
          sessionStorage.setItem("tgcloud_hero_logos", JSON.stringify(newLogos));
        } catch {}
      }
    });

    return () => {
      isMounted = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [heroIdsKey, fetchTmdbLogoForMovie]);

  const handleLogoBroken = useCallback(
    async (movie: MovieMetadata, brokenUrl: string) => {
      failedLogoUrlsRef.current.add(brokenUrl);
      setLogoMap((prev) => {
        const next = { ...prev };
        if (next[movie.id] === brokenUrl) {
          delete next[movie.id];
          try {
            sessionStorage.setItem("tgcloud_hero_logos", JSON.stringify(next));
          } catch {}
        }
        return next;
      });

      const fallbackUrl = await fetchTmdbLogoForMovie(movie);
      if (fallbackUrl && !failedLogoUrlsRef.current.has(fallbackUrl)) {
        setLogoMap((prev) => {
          const next = { ...prev, [movie.id]: fallbackUrl };
          try {
            sessionStorage.setItem("tgcloud_hero_logos", JSON.stringify(next));
          } catch {}
          return next;
        });
      }
    },
    [fetchTmdbLogoForMovie]
  );

  const setSlide = useCallback(
    (next: number) => {
      if (totalSlides <= 0) return;
      const normalized = ((next % totalSlides) + totalSlides) % totalSlides;
      setCurrentIndex(normalized);
      if (roomId) {
        updateSharedFeed({ heroIndex: normalized });
      }
    },
    [totalSlides, roomId, updateSharedFeed]
  );

  const resetTimer = useCallback(() => {
    if (timerRef.current) clearInterval(timerRef.current);
    if (!movies || movies.length <= 1) return;
    // When partner is connected in a room, Host advances slides so both phones stay synced
    if (roomId && partnerName && !isHost) return;
    timerRef.current = setInterval(() => {
      const count = Math.min(movies.length, 6);
      const next = (activeSlideIndexRef.current + 1) % Math.max(1, count);
      setCurrentIndex(next);
      if (roomId) {
        updateSharedFeed({ heroIndex: next });
      }
    }, 7000);
  }, [movies, roomId, partnerName, isHost, updateSharedFeed]);

  const goToNext = useCallback(() => {
    if (totalSlides <= 1) return;
    setSlide(activeSlideIndex + 1);
    resetTimer();
  }, [totalSlides, activeSlideIndex, setSlide, resetTimer]);

  const goToPrev = useCallback(() => {
    if (totalSlides <= 1) return;
    setSlide(activeSlideIndex - 1);
    resetTimer();
  }, [totalSlides, activeSlideIndex, setSlide, resetTimer]);

  useEffect(() => {
    resetTimer();
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [resetTimer]);

  const handleTouchStart = (e: React.TouchEvent) => {
    touchStartX.current = e.touches[0].clientX;
    touchEndX.current = e.touches[0].clientX;
  };

  const handleTouchMove = (e: React.TouchEvent) => {
    touchEndX.current = e.touches[0].clientX;
  };

  const handleTouchEnd = () => {
    if (touchStartX.current !== null && touchEndX.current !== null) {
      const diff = touchStartX.current - touchEndX.current;
      if (diff > 45) {
        goToNext();
      } else if (diff < -45) {
        goToPrev();
      }
    }
    touchStartX.current = null;
    touchEndX.current = null;
  };

  if (!movies || movies.length === 0) {
    return (
      <section className="px-4 sm:px-8 pt-[4.25rem] sm:pt-24">
        <PookieMHeader bowAnchorRef={bowAnchorRef} />
        <div className="relative w-full max-w-7xl mx-auto min-h-[62vh] sm:min-h-[64vh] rounded-[28px] border-2 border-[#1b0a12] skeleton-shimmer shadow-grab-lg overflow-hidden flex flex-col justify-end p-6 sm:p-10">
          <div className="space-y-3 max-w-md mx-auto text-center">
            <div className="h-9 w-56 mx-auto bg-[#1b0a12]/10 rounded-xl" />
            <div className="h-4 w-40 mx-auto bg-[#1b0a12]/10 rounded-lg" />
            <div className="h-11 w-36 mx-auto bg-[#ff4d7c]/30 rounded-full mt-3" />
          </div>
        </div>
      </section>
    );
  }

  const currentMovie = heroList[activeSlideIndex] || heroList[0];
  const genreStr = currentMovie.genres.slice(0, 2).join(" • ");
  const metaLine = `${genreStr ? `${genreStr} • ` : ""}${currentMovie.year || ""}`;
  const synopsis = ((currentMovie as any).overview || (currentMovie as any).description || "").trim();
  const inList = isSaved(currentMovie.id);

  return (
    <section className="px-4 sm:px-8 pt-[4.25rem] sm:pt-24">
      <PookieMHeader bowAnchorRef={bowAnchorRef} />

      {/* Framed Tactile Showcase Card */}
      <div
        onTouchStart={handleTouchStart}
        onTouchMove={handleTouchMove}
        onTouchEnd={handleTouchEnd}
        className="relative max-w-7xl mx-auto w-full overflow-hidden rounded-[28px] border-2 border-[#1b0a12] bg-[#1b0a12] shadow-grab-lg flex flex-col justify-end min-h-[62vh] sm:min-h-[66vh] lg:min-h-[70vh] select-none group/hero"
      >
        {/* Background Poster / Backdrop Slides */}
        <div className="absolute inset-0">
          {heroList.map((movie, idx) => {
            const isActive = idx === activeSlideIndex;
            const imgSrc = movie.backdropUrl || movie.posterUrl || "";

            return (
              <div
                key={movie.id}
                className={`absolute inset-0 transition-opacity duration-1000 ease-in-out ${
                  isActive ? "opacity-100 z-10" : "opacity-0 z-0 pointer-events-none"
                }`}
              >
                {imgSrc ? (
                  <img
                    src={imgSrc}
                    alt={movie.cleanTitle}
                    className={`w-full h-full object-cover object-top sm:object-center transition-transform duration-[8000ms] ease-out ${
                      isActive ? "scale-105" : "scale-100"
                    }`}
                    loading={idx === 0 ? "eager" : "lazy"}
                    decoding="async"
                  />
                ) : (
                  <div
                    className="w-full h-full opacity-70"
                    style={{ background: movie.posterBg }}
                  />
                )}
              </div>
            );
          })}

          {/* Deep Plum-Ink Vignette */}
          <div className="absolute inset-0 z-20 pointer-events-none bg-gradient-to-t from-[#1b0a12] via-[#1b0a12]/45 to-transparent" />
          <div className="absolute bottom-0 left-0 right-0 z-20 pointer-events-none h-52 bg-gradient-to-t from-[#1b0a12] via-[#1b0a12]/90 to-transparent" />
        </div>

        {/* Floating Sticker Badges (Top Corners) */}
        <div className="absolute top-4 left-4 sm:top-6 sm:left-6 z-30 flex flex-wrap items-center gap-2 pointer-events-none">
          <span className="grab-sticker bg-[#ff4d7c] text-[#fffafc] text-[10px] sm:text-[11px] px-3 py-1 rounded-full -rotate-2">
            Featured
          </span>
          {currentMovie.resolutionBadge && (
            <span className="grab-sticker bg-[#fffafc] text-[#1b0a12] text-[10px] sm:text-[11px] px-2.5 py-1 rounded-full rotate-1">
              {currentMovie.resolutionBadge}
            </span>
          )}
        </div>

        {currentMovie.rating > 0 && (
          <div className="absolute top-4 right-4 sm:top-6 sm:right-6 z-30 pointer-events-none">
            <span className="grab-sticker bg-[#fffafc] text-[#1b0a12] text-[11px] px-3 py-1 rounded-full rotate-2">
              <Star className="w-3.5 h-3.5 fill-[#ff4d7c] text-[#ff4d7c]" />
              {currentMovie.rating.toFixed(1)}
            </span>
          </div>
        )}

        {/* Desktop Left/Right Navigation Arrows */}
        {totalSlides > 1 && (
          <>
            <button
              type="button"
              onClick={goToPrev}
              aria-label="Previous featured movie"
              className="hidden md:flex absolute left-5 top-1/2 -translate-y-1/2 z-30 w-11 h-11 rounded-full bg-[#fffafc] border-2 border-[#1b0a12] text-[#1b0a12] items-center justify-center shadow-grab-hard opacity-0 group-hover/hero:opacity-100 hover:bg-[#ff4d7c] hover:text-[#fffafc] hover:scale-105 active:scale-95 transition-all duration-300"
            >
              <ChevronLeft className="w-5 h-5" />
            </button>

            <button
              type="button"
              onClick={goToNext}
              aria-label="Next featured movie"
              className="hidden md:flex absolute right-5 top-1/2 -translate-y-1/2 z-30 w-11 h-11 rounded-full bg-[#fffafc] border-2 border-[#1b0a12] text-[#1b0a12] items-center justify-center shadow-grab-hard opacity-0 group-hover/hero:opacity-100 hover:bg-[#ff4d7c] hover:text-[#fffafc] hover:scale-105 active:scale-95 transition-all duration-300"
            >
              <ChevronRight className="w-5 h-5" />
            </button>
          </>
        )}

        {/* Hero Typography & Tactile CTA */}
        <div className="relative z-30 max-w-2xl mx-auto w-full px-6 pb-8 sm:pb-12 text-center flex flex-col items-center space-y-3">
          {logoMap[currentMovie.id] ? (
            <div
              key={`logo-${currentMovie.id}`}
              className="py-1 min-h-[60px] sm:min-h-[82px] flex items-center justify-center transition-all duration-700 ease-out"
            >
              <img
                src={logoMap[currentMovie.id]}
                alt={currentMovie.cleanTitle}
                referrerPolicy="no-referrer"
                onLoad={(e) => {
                  const img = e.currentTarget;
                  if (img.naturalWidth < 16 || img.naturalHeight < 8) {
                    handleLogoBroken(currentMovie, logoMap[currentMovie.id]);
                  }
                }}
                onError={() => handleLogoBroken(currentMovie, logoMap[currentMovie.id])}
                className="max-h-16 sm:max-h-24 lg:max-h-28 max-w-[240px] sm:max-w-[360px] w-auto h-auto object-contain drop-shadow-[0_10px_25px_rgba(27,10,18,0.9)]"
                loading="eager"
                decoding="async"
              />
            </div>
          ) : (
            <h1
              key={`title-${currentMovie.id}`}
              className="font-display text-4xl sm:text-6xl lg:text-7xl text-[#fffafc] tracking-wide uppercase leading-none drop-shadow-[0_6px_18px_rgba(27,10,18,0.85)] transition-all duration-700 ease-out"
            >
              {currentMovie.cleanTitle}
            </h1>
          )}

          <p
            key={`meta-${currentMovie.id}`}
            className="font-mono text-[11px] sm:text-xs font-bold uppercase tracking-widest text-[#f7dce6] transition-all duration-700 ease-out"
          >
            {metaLine}
          </p>

          {/* Title logo artwork already shows the name — no duplicate big text.
              Keep heading for screen readers; visible text title is the
              fallback above when there is no logo / logo fails to load. */}
          {logoMap[currentMovie.id] && (
            <h1 className="sr-only">{currentMovie.cleanTitle}</h1>
          )}
          {synopsis && (
            <p className="text-xs sm:text-sm leading-relaxed text-[#fffafc]/85 line-clamp-2 max-w-md">
              {synopsis}
            </p>
          )}

          {/* Glossy Hot-Pink Capsule CTA */}
          <div className="pt-2 flex items-center justify-center gap-3">
            <Link
              href={`/movie/${currentMovie.id}?type=${currentMovie.type || "movie"}`}
              prefetch={true}
              onPointerDown={() => {
                if (typeof window !== "undefined") {
                  try {
                    sessionStorage.setItem(
                      `tgcloud_active_movie_${currentMovie.id}`,
                      JSON.stringify(currentMovie)
                    );
                    sessionStorage.setItem("tgcloud_home_scroll", window.scrollY.toString());
                  } catch {}
                }
              }}
              className="ink-capsule-pill rounded-full inline-flex items-center gap-2 px-8 py-3 font-extrabold text-xs sm:text-sm text-[#fffafc] tracking-tight shadow-[0_12px_30px_rgba(255,77,124,0.45)] hover:brightness-110 active:scale-[0.98] transition-all"
            >
              <Play className="w-4 h-4 fill-current shrink-0" />
              <span>Watch Now</span>
            </Link>
            <button
              type="button"
              onClick={() => toggleWatchlist(currentMovie)}
              aria-label={inList ? "Remove from My List" : "Add to My List"}
              className={`rounded-full inline-flex items-center gap-1.5 px-5 py-3 font-extrabold text-xs sm:text-sm tracking-tight border-2 transition-all active:scale-[0.98] ${
                inList
                  ? "bg-[#ff4d7c] border-[#ff4d7c] text-[#fffafc]"
                  : "bg-[#fffafc]/15 backdrop-blur-md border-[#fffafc]/60 text-[#fffafc] hover:bg-[#fffafc]/25"
              }`}
            >
              {inList ? <Check className="w-4 h-4 shrink-0" /> : <Plus className="w-4 h-4 shrink-0" />}
              <span>{inList ? "In List" : "List"}</span>
            </button>
          </div>

          {/* Slide Indicators */}
          <div className="flex items-center justify-center gap-2 pt-3">
            {Array.from({ length: totalSlides }).map((_, idx) => {
              const isActive = idx === activeSlideIndex;
              return (
                <button
                  key={idx}
                  type="button"
                  onClick={() => {
                    setSlide(idx);
                    resetTimer();
                  }}
                  aria-label={`Go to slide ${idx + 1}`}
                  className={`h-1.5 rounded-full transition-all duration-500 ease-out ${
                    isActive
                      ? "w-8 bg-[#ff4d7c] shadow-[0_0_12px_rgba(255,77,124,0.65)]"
                      : "w-2 bg-white/40 hover:bg-white/75"
                  }`}
                />
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
