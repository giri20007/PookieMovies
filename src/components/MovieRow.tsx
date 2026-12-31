"use client";

import React, { useRef, useEffect, useState } from "react";
import { ChevronRight, ChevronLeft } from "lucide-react";
import { MovieMetadata } from "../types";
import { MovieCard } from "./MovieCard";
import { SectionHeading } from "./SectionHeading";

interface MovieRowProps {
  title: string;
  movies: MovieMetadata[];
  onSeeMore?: () => void;
  isNumberedRow?: boolean;
}

export function MovieRow({ title, movies, onSeeMore, isNumberedRow = false }: MovieRowProps) {
  const rowRef = useRef<HTMLDivElement>(null);
  const [visibleSet, setVisibleSet] = useState<Set<string>>(() => {
    // Show first few immediately so initial render has zero flash
    return new Set((movies || []).slice(0, 7).map((m) => m.id));
  });

  useEffect(() => {
    const container = rowRef.current;
    if (!container || !movies || movies.length === 0) return;

    const cards = container.querySelectorAll<HTMLElement>("[data-row-card-id]");
    if (cards.length === 0) return;

    const observer = new IntersectionObserver(
      (entries) => {
        setVisibleSet((prev) => {
          let changed = false;
          const next = new Set(prev);
          entries.forEach((entry) => {
            const id = (entry.target as HTMLElement).dataset.rowCardId;
            if (!id) return;
            if (entry.isIntersecting) {
              if (!next.has(id)) {
                next.add(id);
                changed = true;
              }
            } else {
              if (next.has(id)) {
                next.delete(id);
                changed = true;
              }
            }
          });
          return changed ? next : prev;
        });
      },
      {
        root: container,
        threshold: 0.12,
        rootMargin: "0px 40px 0px 40px",
      }
    );

    cards.forEach((card) => observer.observe(card));
    return () => observer.disconnect();
  }, [movies]);

  if (!movies || movies.length === 0) {
    return null;
  }

  const scroll = (direction: "left" | "right") => {
    if (rowRef.current) {
      const scrollAmount = direction === "left" ? -520 : 520;
      rowRef.current.scrollBy({ left: scrollAmount, behavior: "smooth" });
    }
  };

  return (
    <section className="relative max-w-7xl mx-auto w-full my-6 sm:my-9 px-4 sm:px-8 select-none group/row">
      {/* Animated Branded Section Header */}
      <div className="flex items-center justify-between mb-3.5 sm:mb-4">
        <SectionHeading
          title={title}
          isNumberedRow={isNumberedRow}
          onClick={onSeeMore}
        />
      </div>

      {/* Carousel container with Desktop Navigation Arrows */}
      <div className="relative">
        <button
          type="button"
          onClick={() => scroll("left")}
          aria-label="Scroll left"
          className="hidden md:flex absolute -left-3 top-1/2 -translate-y-1/2 z-20 w-10 h-10 rounded-full bg-[#fffafc] border-2 border-[#1b0a12] shadow-grab-hard items-center justify-center text-[#1b0a12] opacity-0 group-hover/row:opacity-100 hover:bg-[#ff4d7c] hover:text-[#fffafc] hover:scale-105 active:scale-95 transition-all duration-300"
        >
          <ChevronLeft className="w-5 h-5" />
        </button>

        <button
          type="button"
          onClick={() => scroll("right")}
          aria-label="Scroll right"
          className="hidden md:flex absolute -right-3 top-1/2 -translate-y-1/2 z-20 w-10 h-10 rounded-full bg-[#fffafc] border-2 border-[#1b0a12] shadow-grab-hard items-center justify-center text-[#1b0a12] opacity-0 group-hover/row:opacity-100 hover:bg-[#ff4d7c] hover:text-[#fffafc] hover:scale-105 active:scale-95 transition-all duration-300"
        >
          <ChevronRight className="w-5 h-5" />
        </button>

        <div
          ref={rowRef}
          className={`flex items-start ${
            isNumberedRow ? "gap-3 sm:gap-5" : "gap-4 sm:gap-5"
          } overflow-x-auto scrollbar-none scroll-smooth pb-3 pt-2 -mx-4 px-4 sm:-mx-8 sm:px-8`}
          style={{
            scrollbarWidth: "none",
            msOverflowStyle: "none",
            WebkitOverflowScrolling: "touch",
          }}
        >
          {movies.map((movie, idx) => {
            const isVisible = visibleSet.has(movie.id);
            const rankNum = idx + 1;

            if (isNumberedRow) {
              return (
                <div
                  key={movie.id}
                  data-row-card-id={movie.id}
                  className={`group/top10 row-card-item relative flex-none ${
                    isVisible
                      ? "opacity-100 scale-100 translate-y-0"
                      : "opacity-35 scale-[0.92] translate-y-2.5"
                  }`}
                >
                  <MovieCard
                    movie={movie}
                    topRank={rankNum}
                    topRankVisible={isVisible}
                  />
                </div>
              );
            }

            return (
              <div
                key={movie.id}
                data-row-card-id={movie.id}
                className={`row-card-item flex-none ${
                  isVisible
                    ? "opacity-100 scale-100 translate-y-0"
                    : "opacity-35 scale-[0.9] translate-y-2.5"
                }`}
              >
                <MovieCard movie={movie} isCarouselItem={true} />
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}

export function MovieRowSkeleton({ title, count = 6 }: { title?: string; count?: number }) {
  return (
    <section className="relative max-w-7xl mx-auto w-full my-6 sm:my-9 px-4 sm:px-8 select-none">
      {title && (
        <div className="flex items-center justify-between mb-3 sm:mb-4">
          <div className="h-6 w-40 bg-[#1b0a12]/10 rounded-full animate-pulse" />
        </div>
      )}
      <div className="flex gap-4 sm:gap-5 overflow-hidden py-1">
        {Array.from({ length: count }).map((_, i) => (
          <div key={i} className="flex-none w-[152px] sm:w-[182px] md:w-[204px] space-y-2.5">
            <div className="aspect-[2/3] rounded-[20px] bg-[#fffafc]/70 border-2 border-[#1b0a12]/15 animate-pulse" />
            <div className="h-3.5 w-3/4 bg-[#1b0a12]/10 rounded-full animate-pulse" />
          </div>
        ))}
      </div>
    </section>
  );
}
