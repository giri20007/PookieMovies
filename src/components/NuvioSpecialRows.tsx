"use client";

import React, { useRef, useMemo } from "react";
import { ChevronRight, ChevronLeft, Music, Trophy, Film, Laugh, Zap, Heart, Ghost, Rocket, Sparkles, Clapperboard } from "lucide-react";

const GENRE_ICONS: Record<string, any> = {
  Music, Sport: Trophy, Action: Zap, Comedy: Laugh, Romance: Heart,
  Horror: Ghost, "Sci-Fi": Rocket, Animation: Sparkles, Anime: Sparkles,
  Cartoons: Clapperboard,
};
import { MovieMetadata } from "../types";
import { SectionHeading } from "./SectionHeading";

interface GenreTilesRowProps {
  movies?: MovieMetadata[];
  onSelectTag?: (tag: string) => void;
}

// Exact genres supported by TeleStremio manifest.json
const REAL_GENRES = [
  { name: "Action", bg: "linear-gradient(135deg, #3b0d1e 0%, #1b0a12 100%)" },
  { name: "Comedy", bg: "linear-gradient(135deg, #4a152c 0%, #1b0a12 100%)" },
  { name: "Thriller", bg: "linear-gradient(135deg, #1b0a12 0%, #3d1227 100%)" },
  { name: "Drama", bg: "linear-gradient(135deg, #2b1320 0%, #1b0a12 100%)" },
  { name: "Crime", bg: "linear-gradient(135deg, #2d0f1b 0%, #12060c 100%)" },
  { name: "Sci-Fi", bg: "linear-gradient(135deg, #1f1235 0%, #1b0a12 100%)" },
  { name: "Romance", bg: "linear-gradient(135deg, #5c1330 0%, #1b0a12 100%)" },
  { name: "Horror", bg: "linear-gradient(135deg, #240914 0%, #0d0307 100%)" },
  { name: "Adventure", bg: "linear-gradient(135deg, #31172a 0%, #1b0a12 100%)" },
  { name: "Animation", bg: "linear-gradient(135deg, #3c1432 0%, #1b0a12 100%)" },
  { name: "Anime", bg: "linear-gradient(135deg, #54123b 0%, #1b0a12 100%)" },
  { name: "Cartoons", bg: "linear-gradient(135deg, #421738 0%, #1b0a12 100%)" },
  { name: "Mystery", bg: "linear-gradient(135deg, #211026 0%, #1b0a12 100%)" },
  { name: "Fantasy", bg: "linear-gradient(135deg, #33132b 0%, #1b0a12 100%)" },
  { name: "Family", bg: "linear-gradient(135deg, #46172a 0%, #1b0a12 100%)" },
  { name: "History", bg: "linear-gradient(135deg, #2f181f 0%, #1b0a12 100%)" },
  { name: "Biography", bg: "linear-gradient(135deg, #381523 0%, #1b0a12 100%)" },
  { name: "Documentary", bg: "linear-gradient(135deg, #261420 0%, #1b0a12 100%)" },
  { name: "War", bg: "linear-gradient(135deg, #2c1018 0%, #14070b 100%)" },
  { name: "Music", bg: "linear-gradient(135deg, #ff4d7c 0%, #7a1038 100%)" },
  { name: "Sport", bg: "linear-gradient(135deg, #ff8fab 0%, #5c1330 100%)" },
  { name: "Western", bg: "linear-gradient(135deg, #3b1c1f 0%, #1b0a12 100%)" },
];

export function GenreTilesRow({ movies = [], onSelectTag }: GenreTilesRowProps) {
  const rowRef = useRef<HTMLDivElement>(null);

  // Match each real genre with a real backdrop/poster from loaded catalog movies
  const genreTiles = useMemo(() => {
    const usedIds = new Set<string>();
    return REAL_GENRES.map((g) => {
      const lowerName = g.name.toLowerCase();
      const matchFn = (m: MovieMetadata) => {
        if (lowerName === "anime") {
          return (
            (m.country || "").toLowerCase().includes("japan") &&
            m.genres.some((mg) => mg.toLowerCase() === "animation")
          );
        }
        if (lowerName === "cartoons") {
          return (
            m.type === "series" &&
            !(m.country || "").toLowerCase().includes("japan") &&
            m.genres.some((mg) => mg.toLowerCase() === "animation")
          );
        }
        return m.genres.some((mg) => mg.toLowerCase() === lowerName);
      };

      const match =
        movies.find(
          (m) => !usedIds.has(m.id) && (m.backdropUrl || m.posterUrl) && matchFn(m)
        ) ||
        movies.find((m) => (m.backdropUrl || m.posterUrl) && matchFn(m));

      if (match) usedIds.add(match.id);

      return {
        ...g,
        image: match?.backdropUrl || match?.posterUrl || null,
      };
    });
  }, [movies]);

  const scroll = (direction: "left" | "right") => {
    if (rowRef.current) {
      const scrollAmount = direction === "left" ? -420 : 420;
      rowRef.current.scrollBy({ left: scrollAmount, behavior: "smooth" });
    }
  };

  return (
    <section className="relative max-w-7xl mx-auto w-full my-6 sm:my-8 px-4 sm:px-8 select-none group/genre-row">
      <div className="flex items-center justify-between mb-3.5 sm:mb-4">
        <SectionHeading title="Genres" showArrow={true} />
      </div>

      <div className="relative">
        <button
          type="button"
          onClick={() => scroll("left")}
          aria-label="Scroll left"
          className="hidden md:flex absolute -left-3 top-1/2 -translate-y-1/2 z-20 w-10 h-10 rounded-full bg-[#fffafc] border-2 border-[#1b0a12] shadow-grab-hard items-center justify-center text-[#1b0a12] opacity-0 group-hover/genre-row:opacity-100 hover:bg-[#ff4d7c] hover:text-[#fffafc] hover:scale-105 active:scale-95 transition-all duration-300"
        >
          <ChevronLeft className="w-5 h-5" />
        </button>

        <button
          type="button"
          onClick={() => scroll("right")}
          aria-label="Scroll right"
          className="hidden md:flex absolute -right-3 top-1/2 -translate-y-1/2 z-20 w-10 h-10 rounded-full bg-[#fffafc] border-2 border-[#1b0a12] shadow-grab-hard items-center justify-center text-[#1b0a12] opacity-0 group-hover/genre-row:opacity-100 hover:bg-[#ff4d7c] hover:text-[#fffafc] hover:scale-105 active:scale-95 transition-all duration-300"
        >
          <ChevronRight className="w-5 h-5" />
        </button>

        <div
          ref={rowRef}
          className="flex items-center gap-4 sm:gap-5 overflow-x-auto scrollbar-none scroll-smooth pb-3 pt-1 -mx-4 px-4 sm:-mx-8 sm:px-8"
          style={{
            scrollbarWidth: "none",
            msOverflowStyle: "none",
            WebkitOverflowScrolling: "touch",
          }}
        >
          {genreTiles.map((g) => (
            <button
              key={g.name}
              type="button"
              onClick={() => onSelectTag && onSelectTag(g.name)}
              className="flex-none w-[165px] sm:w-[200px] aspect-[16/9] rounded-[20px] overflow-hidden relative border-2 border-[#1b0a12] shadow-grab transition-all duration-300 ease-[cubic-bezier(0.34,1.35,0.5,1)] hover:-translate-y-1.5 hover:shadow-[0_6px_0_#1b0a12,0_14px_26px_rgba(40,14,28,0.2)] active:scale-95 text-left group"
              style={{ background: g.bg }}
            >
              {g.image && (
                <img
                  src={g.image}
                  alt={g.name}
                  onError={(e) => {
                    (e.currentTarget as HTMLImageElement).style.display = "none";
                  }}
                  className="w-full h-full object-cover transition-transform duration-500 ease-out group-hover:scale-105"
                  loading="lazy"
                  decoding="async"
                />
              )}
              {!g.image &&
                (() => {
                  const Icon = GENRE_ICONS[g.name] || Film;
                  return (
                    <div className="absolute inset-0 flex items-center justify-center pb-6">
                      <Icon className="w-12 h-12 text-[#fffafc]/90 drop-shadow-lg" />
                    </div>
                  );
                })()}

              <div className="absolute inset-0 bg-gradient-to-t from-[#1b0a12] via-[#1b0a12]/35 to-transparent" />

              <div className="absolute bottom-3 left-3.5 right-3.5 flex items-center justify-between pointer-events-none">
                <span className="font-bold text-sm sm:text-base text-[#fffafc] tracking-tight drop-shadow-lg">
                  {g.name}
                </span>
                <ChevronRight className="w-4 h-4 text-[#ff4d7c] opacity-80 group-hover:translate-x-0.5 transition-transform" />
              </div>
            </button>
          ))}
        </div>
      </div>
    </section>
  );
}
