"use client";

import React, { useState } from "react";
import Link from "next/link";
import { Film, Star } from "lucide-react";
import { MovieMetadata } from "../types";

interface MovieCardProps {
  movie: MovieMetadata;
  isCarouselItem?: boolean;
  onHover?: (movie: MovieMetadata) => void;
  rank?: number;
  topRank?: number;
  topRankVisible?: boolean;
}

export function MovieCard({
  movie,
  isCarouselItem = false,
  onHover,
  rank,
  topRank,
  topRankVisible = true,
}: MovieCardProps) {
  const hasRealQuality = Boolean(movie.resolutionBadge);
  const is4K = movie.resolutionBadge?.includes("4K");
  const is1080 = movie.resolutionBadge?.includes("1080");
  const officialLogoUrl =
    movie.logoUrl ||
    (/^tt\d+$/i.test(movie.id)
      ? `https://images.metahub.space/logo/medium/${movie.id}/img`
      : null);
  const [logoStatus, setLogoStatus] = useState<"idle" | "loaded" | "error">("idle");
  const [posterBroken, setPosterBroken] = useState(false);
  const showRating = movie.rating > 0 && movie.rating <= 9.5;
  const shortGenre = (g?: string) =>
    !g
      ? ""
      : g === "Science Fiction"
      ? "Sci-Fi"
      : g === "Science-Fiction"
      ? "Sci-Fi"
      : g;
  const isDoubleDigit = typeof topRank === "number" && topRank >= 10;

  const handlePointerDown = () => {
    if (typeof window !== "undefined") {
      try {
        sessionStorage.setItem(
          `tgcloud_active_movie_${movie.id}`,
          JSON.stringify(movie)
        );
        sessionStorage.setItem("tgcloud_home_scroll", window.scrollY.toString());
      } catch {}
    }
  };

  return (
    <div
      onMouseEnter={() => {
        if (onHover) onHover(movie);
      }}
      className={`group select-none flex flex-col ${
        topRank !== undefined
          ? isDoubleDigit
            ? "flex-none w-[196px] sm:w-[232px] md:w-[260px] pl-[58px] sm:pl-[74px] md:pl-[84px]"
            : "flex-none w-[176px] sm:w-[210px] md:w-[234px] pl-[38px] sm:pl-[50px] md:pl-[56px]"
          : isCarouselItem
          ? "flex-none w-[152px] sm:w-[182px] md:w-[204px]"
          : "w-full"
      }`}
    >
      <Link
        href={`/movie/${movie.id}?type=${movie.type || "movie"}`}
        prefetch={true}
        onPointerDown={handlePointerDown}
        className="block w-full outline-none focus-visible:ring-2 focus-visible:ring-[#ff4d7c] rounded-[20px]"
      >
        {/* Poster Wrapper: Anchors Top 10 Numeral Flush with Bottom of Poster */}
        <div className="relative w-full">
          {topRank !== undefined && (
            <span
              aria-hidden="true"
              style={{ animationDelay: `${Math.min(topRank - 1, 6) * 55}ms` }}
              className={`top10-rank-num pointer-events-none select-none absolute bottom-0 ${
                isDoubleDigit
                  ? "-left-[56px] sm:-left-[72px] md:-left-[82px] text-[96px] sm:text-[120px] md:text-[138px]"
                  : "-left-[36px] sm:-left-[48px] md:-left-[54px] text-[116px] sm:text-[144px] md:text-[162px]"
              } z-0 ${topRankVisible ? "top10-rank-visible" : ""}`}
            >
              {topRank}
            </span>
          )}

          {/* Tactile Paper-Framed 2:3 Poster Card */}
          <div
            data-poster-card="true"
            data-poster-key={`${movie.type || "movie"}:${movie.id}`}
            className="relative z-10 w-full aspect-[2/3] rounded-[20px] overflow-hidden bg-[#fffafc] border-2 border-[#1b0a12] shadow-grab transition-transform duration-300 ease-[cubic-bezier(0.34,1.35,0.5,1)] group-hover:-translate-y-1.5 group-hover:shadow-[0_6px_0_#1b0a12,0_14px_26px_rgba(40,14,28,0.2)] active:translate-y-0.5 active:scale-[0.98]"
            style={{ background: "#fcebf1" }}
          >
            {movie.posterUrl && !posterBroken ? (
              <img
                src={movie.posterUrl}
                alt={movie.cleanTitle}
                onError={() => setPosterBroken(true)}
                className="w-full h-full object-cover transition-transform duration-500 ease-out group-hover:scale-105"
                loading="lazy"
                decoding="async"
              />
            ) : (
              <div className="w-full h-full flex flex-col items-center justify-center gap-1.5 p-3 text-center bg-gradient-to-br from-[#fcebf1] via-[#ffd9e6] to-[#ffb9d0]">
                <span className="font-display text-4xl leading-none text-[#ff4d7c]">
                  {(movie.cleanTitle || "?").trim().charAt(0).toUpperCase()}
                </span>
                <Film className="w-6 h-6 text-[#1b0a12]/50" />
                <span className="text-xs font-bold text-[#1b0a12] line-clamp-3">
                  {movie.cleanTitle}
                </span>
              </div>
            )}

            {/* Bottom Dark Vignette + Official Title Logo Placement */}
            <div
              className={`absolute inset-x-0 bottom-0 bg-gradient-to-t ${
                logoStatus === "loaded"
                  ? "from-[#1b0a12]/95 via-[#1b0a12]/65 to-transparent pt-10 pb-2.5 px-2.5"
                  : "from-[#1b0a12]/55 via-transparent to-transparent h-1/2"
              } flex items-end justify-center pointer-events-none z-10`}
            >
              {officialLogoUrl && logoStatus !== "error" && (
                <img
                  src={officialLogoUrl}
                  alt=""
                  loading="lazy"
                  decoding="async"
                  onLoad={() => setLogoStatus("loaded")}
                  onError={() => setLogoStatus("error")}
                  className={`max-h-9 sm:max-h-11 max-w-[88%] object-contain drop-shadow-[0_2px_8px_rgba(0,0,0,0.95)] transition-opacity duration-300 ${
                    logoStatus === "loaded" ? "opacity-100" : "opacity-0 absolute"
                  }`}
                />
              )}
            </div>

            {/* Sticker Rank Badge (#1, #2...) */}
            {rank !== undefined && topRank === undefined && (
              <div className="absolute top-2.5 left-2.5 z-20 flex items-center justify-center min-w-[26px] h-[22px] px-1.5 rounded-md bg-[#ff4d7c] text-[#fffafc] border border-[#1b0a12] shadow-[0_2px_0_#1b0a12] font-mono font-bold text-[11px] -rotate-3">
                #{rank}
              </div>
            )}

            {/* Show quality badge ONLY if verified from real streams; show SERIES tag for series */}
            {(hasRealQuality || movie.type === "series") && (
              <div
                className={`absolute top-2.5 ${
                  rank !== undefined && topRank === undefined ? "left-11" : "left-2.5"
                } flex items-center gap-1 z-10 pointer-events-none`}
              >
                {hasRealQuality ? (
                  <span
                    className={`px-1.5 py-0.5 rounded-md font-mono text-[9px] font-bold tracking-wider uppercase border border-[#1b0a12] shadow-[0_2px_0_#1b0a12] ${
                      is4K
                        ? "bg-[#ff4d7c] text-[#fffafc]"
                        : is1080
                        ? "bg-[#fffafc] text-[#1b0a12]"
                        : "bg-[#1b0a12] text-[#fffafc]"
                    }`}
                  >
                    {is4K ? "4K" : is1080 ? "FHD" : "HD"}
                  </span>
                ) : (
                  <span className="px-1.5 py-0.5 rounded-md font-mono text-[9px] font-bold tracking-wider uppercase border border-[#1b0a12] shadow-[0_2px_0_#1b0a12] bg-[#fffafc] text-[#1b0a12]">
                    SERIES
                  </span>
                )}
              </div>
            )}

            {/* Rating Sticker */}
            {showRating && (
              <div className="absolute top-2.5 right-2.5 flex items-center gap-1 bg-[#1b0a12] text-[#fffafc] px-1.5 py-0.5 rounded-md font-mono text-[10px] font-bold border border-[#fffafc]/20 shadow-sm z-10 pointer-events-none">
                <Star className="w-2.5 h-2.5 fill-[#ff4d7c] text-[#ff4d7c]" />
                <span>{movie.rating.toFixed(1)}</span>
              </div>
            )}
          </div>
        </div>

        {/* Clean Editorial Typography Below Poster (Zero Rank Overlap) */}
        <div className="relative z-10 mt-2.5 space-y-0.5 px-0.5">
          <h4 className="text-[13px] sm:text-sm font-bold text-[#1b0a12] line-clamp-2 leading-snug group-hover:text-[#ff4d7c] transition-colors duration-200">
            {movie.cleanTitle}
          </h4>
          <p className="font-mono text-[10px] sm:text-[11px] font-medium text-[#1b0a12]/60 line-clamp-1">
            {movie.year || ""}
            {movie.year && movie.genres && movie.genres.length > 0 ? " · " : ""}
            {movie.genres && movie.genres.length > 0 ? shortGenre(movie.genres[0]) : ""}
          </p>
        </div>
      </Link>
    </div>
  );
}
