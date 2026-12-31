"use client";

import React, { useState, useEffect, useRef } from "react";
import Link from "next/link";
import { Play, Trash2 } from "lucide-react";
import { SectionHeading } from "./SectionHeading";
import { useLongPressReveal } from "../hooks/useLongPressReveal";

export interface WatchProgressItem {
  id: string;
  cleanTitle: string;
  year?: string | null;
  posterUrl?: string | null;
  backdropUrl?: string | null;
  currentTime: number;
  duration: number;
  progressPercent: number;
  resolutionBadge?: string;
  updatedAt: number;
}

export function ContinueWatchingRow() {
  const [items, setItems] = useState<WatchProgressItem[]>([]);
  const rowRef = useRef<HTMLDivElement>(null);
  const { activeId: activeDeleteId, setActiveId: setActiveDeleteId, getCardProps } =
    useLongPressReveal("cw");

  useEffect(() => {
    try {
      const stored = localStorage.getItem("tgstream_watch_progress");
      if (stored) {
        const parsed: WatchProgressItem[] = JSON.parse(stored);
        const valid = parsed.filter(
          (p) => p.currentTime > 15 && p.progressPercent < 95
        );
        valid.sort((a, b) => b.updatedAt - a.updatedAt);
        setItems(valid);
      }
    } catch {}
  }, []);

  const removeItem = (id: string, e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    const updated = items.filter((item) => item.id !== id);
    setItems(updated);
    setActiveDeleteId((cur) => (cur === id ? null : cur));
    try {
      localStorage.setItem("tgstream_watch_progress", JSON.stringify(updated));
    } catch {}
  };

  if (items.length === 0) {
    return null;
  }

  return (
    <section className="relative max-w-7xl mx-auto w-full my-6 sm:my-8 px-4 sm:px-8 select-none">
      <div className="flex items-center justify-between mb-3.5 sm:mb-4">
        <SectionHeading title="Continue Watching" showArrow={false} />
      </div>

      <div
        ref={rowRef}
        className="flex items-center gap-4 sm:gap-5 overflow-x-auto scrollbar-none scroll-smooth pb-3 pt-1 -mx-4 px-4 sm:-mx-8 sm:px-8"
        style={{
          scrollbarWidth: "none",
          msOverflowStyle: "none",
          WebkitOverflowScrolling: "touch",
        }}
      >
        {items.map((item) => {
          const isDeleteVisible = activeDeleteId === item.id;
          return (
            <Link
              key={item.id}
              href={`/movie/${item.id}?resume=1`}
              {...getCardProps(item.id)}
              className={`flex-none w-[195px] sm:w-[235px] aspect-[16/10] group relative rounded-[20px] overflow-hidden bg-[#1b0a12] transition-all duration-300 ease-[cubic-bezier(0.34,1.35,0.5,1)] ${
                isDeleteVisible
                  ? "border-2 border-[#ff4d7c] scale-[0.97] shadow-[0_12px_28px_rgba(255,77,124,0.35)]"
                  : "border border-[#1b0a12]/15 shadow-[0_10px_28px_rgba(27,10,18,0.14)] hover:-translate-y-1.5 hover:shadow-[0_18px_34px_rgba(27,10,18,0.22)]"
              }`}
            >
              {item.backdropUrl || item.posterUrl ? (
                <img
                  src={item.backdropUrl || item.posterUrl || ""}
                  alt={item.cleanTitle}
                  draggable={false}
                  className={`w-full h-full object-cover transition-all duration-500 ease-out ${
                    isDeleteVisible ? "brightness-75 scale-105" : "group-hover:scale-105"
                  }`}
                />
              ) : (
                <div className="w-full h-full flex items-center justify-center bg-[#1b0a12] text-[#fffafc]">
                  <Play className="w-6 h-6 fill-[#ff4d7c]/40 text-[#ff4d7c]" />
                </div>
              )}

              <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/25 to-transparent" />

              {isDeleteVisible && (
                <button
                  type="button"
                  data-lp-delete="true"
                  onClick={(e) => removeItem(item.id, e)}
                  className="absolute top-2.5 right-2.5 z-20 w-7 h-7 sm:w-8 sm:h-8 rounded-full bg-[#fffafc] hover:bg-[#ff4d7c] text-[#1b0a12] hover:text-[#fffafc] border border-[#1b0a12] active:scale-75 flex items-center justify-center transition-all duration-200 shadow-md cursor-pointer"
                  title="Remove from Continue Watching"
                  aria-label="Remove from Continue Watching"
                >
                  <Trash2 className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                </button>
              )}

              <div className="absolute bottom-3 left-3 right-3">
                <span className="text-xs sm:text-sm font-bold text-[#fffafc] block truncate drop-shadow-md">
                  {item.cleanTitle}
                </span>
              </div>

              <div className="absolute bottom-0 left-0 right-0 h-1.5 bg-white/25">
                <div
                  className="h-full bg-[#ff4d7c]"
                  style={{ width: `${Math.min(100, Math.max(5, item.progressPercent))}%` }}
                />
              </div>
            </Link>
          );
        })}
      </div>
    </section>
  );
}
