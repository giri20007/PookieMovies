"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Film } from "lucide-react";
import { MovieMetadata } from "../types";
import { fetchCatalogMovies } from "../lib/api";
import { SectionHeading } from "./SectionHeading";

interface MoodConfig {
  id: string;
  title: string;
  subtitle: string;
  bg: string;
  accent: string;
}

const MOOD_DECK: MoodConfig[] = [
  {
    id: "Romance",
    title: "Romance",
    subtitle: "Love stories & late-night feels",
    bg: "from-[#350d20] via-[#4a122c] to-[#1b0a12]",
    accent: "#ff4d7c",
  },
  {
    id: "Action",
    title: "Action",
    subtitle: "High stakes & adrenaline",
    bg: "from-[#22101a] via-[#3b1525] to-[#14070e]",
    accent: "#ff6b4a",
  },
  {
    id: "Anime",
    title: "Anime",
    subtitle: "Iconic arcs & animated worlds",
    bg: "from-[#1d1233] via-[#2b1749] to-[#15091f]",
    accent: "#c084fc",
  },
  {
    id: "Thriller",
    title: "Thriller",
    subtitle: "Twists you never saw coming",
    bg: "from-[#17121c] via-[#2a1a2e] to-[#0f0812]",
    accent: "#ff4d7c",
  },
  {
    id: "Comedy",
    title: "Comedy",
    subtitle: "Easy laughs & feel-good picks",
    bg: "from-[#301614] via-[#471f1b] to-[#1b0a12]",
    accent: "#fbbf24",
  },
  {
    id: "Sci-Fi",
    title: "Sci-Fi",
    subtitle: "Space, time & mind-benders",
    bg: "from-[#0e1f2c] via-[#172b3d] to-[#100a18]",
    accent: "#38bdf8",
  },
  {
    id: "Horror",
    title: "Horror",
    subtitle: "Watch together with lights off",
    bg: "from-[#1b070c] via-[#320a14] to-[#0c0407]",
    accent: "#ef4444",
  },
  {
    id: "Animation",
    title: "Animation",
    subtitle: "Color-drenched magic & classics",
    bg: "from-[#2c1229] via-[#42183a] to-[#1b0a12]",
    accent: "#f472b6",
  },
  {
    id: "Mystery",
    title: "Mystery",
    subtitle: "Dark clues & whodunits",
    bg: "from-[#161926] via-[#23283d] to-[#100b17]",
    accent: "#a78bfa",
  },
  {
    id: "Drama",
    title: "Drama",
    subtitle: "Unforgettable performances",
    bg: "from-[#29131d] via-[#3f1c2b] to-[#1b0a12]",
    accent: "#fb7185",
  },
];

function circularOffset(index: number, active: number, total: number): number {
  let diff = (index - active) % total;
  if (diff > total / 2) diff -= total;
  if (diff < -total / 2) diff += total;
  return diff;
}

export function ExploreMoodsDeck({
  poolMovies,
  onSelectMood,
}: {
  poolMovies: MovieMetadata[];
  onSelectMood: (mood: string) => void;
}) {
  const total = MOOD_DECK.length;
  const [activeIdx, setActiveIdx] = useState<number>(0);
  const [extraByGenre, setExtraByGenre] = useState<Record<string, MovieMetadata[]>>({});

  const activeIdxRef = useRef<number>(0);
  const cardRefs = useRef<(HTMLDivElement | null)[]>([]);
  const dragActiveRef = useRef<boolean>(false);
  const startXRef = useRef<number>(0);
  const startYRef = useRef<number>(0);
  const lockAxisRef = useRef<"x" | "y" | null>(null);
  const dragXRef = useRef<number>(0);
  const didDragRef = useRef<boolean>(false);
  const rafRef = useRef<number | null>(null);
  const fetchedGenresRef = useRef<Set<string>>(new Set());

  const thumbnailsByMood = useMemo(() => {
    const map: Record<string, MovieMetadata[]> = {};
    for (const mood of MOOD_DECK) {
      const mLower = mood.id.toLowerCase();
      const fromPool = poolMovies.filter((m) => {
        if (!m.posterUrl) return false;
        if (mLower === "anime") {
          const c = (m.country || "").toLowerCase();
          return (
            c.includes("japan") ||
            (m.genres || []).some((g) => g.toLowerCase().includes("anim"))
          );
        }
        return (m.genres || []).some((g) => g.toLowerCase().includes(mLower));
      });
      const merged = [...(extraByGenre[mood.id] || []), ...fromPool];
      const seen = new Set<string>();
      const unique: MovieMetadata[] = [];
      for (const item of merged) {
        if (item.posterUrl && !seen.has(item.id)) {
          seen.add(item.id);
          unique.push(item);
        }
        if (unique.length >= 3) break;
      }
      map[mood.id] = unique;
    }
    return map;
  }, [poolMovies, extraByGenre]);

  // Pre-fetch 3 thumbnails per visible mood once without causing drag re-renders
  useEffect(() => {
    const nearby = [
      activeIdx,
      (activeIdx + 1) % total,
      (activeIdx - 1 + total) % total,
      (activeIdx + 2) % total,
    ];
    nearby.forEach((idx) => {
      const mood = MOOD_DECK[idx];
      if (!mood) return;
      if ((thumbnailsByMood[mood.id]?.length || 0) >= 3) return;
      if (fetchedGenresRef.current.has(mood.id)) return;
      fetchedGenresRef.current.add(mood.id);

      fetchCatalogMovies({ genre: mood.id, type: "all", page: 1 })
        .then((res) => {
          const withPosters = (res.items || [])
            .filter((m) => Boolean(m.posterUrl))
            .slice(0, 4);
          if (withPosters.length > 0) {
            setExtraByGenre((prev) => ({ ...prev, [mood.id]: withPosters }));
          }
        })
        .catch(() => {});
    });
  }, [activeIdx, total, thumbnailsByMood]);

  // Direct DOM GPU transform updates for 120fps zero-lag mobile swiping
  const applyTransforms = useCallback(
    (dragPx: number, animate: boolean) => {
      const dragProgress = dragPx / 185;
      const curActive = activeIdxRef.current;

      for (let idx = 0; idx < total; idx++) {
        const el = cardRefs.current[idx];
        if (!el) continue;

        const baseOffset = circularOffset(idx, curActive, total);
        const pos = baseOffset + dragProgress;
        const absPos = Math.abs(pos);

        el.style.transition = animate
          ? "transform 0.44s cubic-bezier(0.22, 1.22, 0.36, 1), opacity 0.32s ease"
          : "none";

        if (absPos > 2.75) {
          el.style.opacity = "0";
          el.style.pointerEvents = "none";
          el.style.transform = `translate3d(${pos * 42}%, ${absPos * 14}px, 0) scale(0.7)`;
          continue;
        }

        const tx = pos * 42;
        const ty = absPos * 14;
        const scale = Math.max(0.74, 1 - absPos * 0.15);
        const rot = pos * 9;
        const z = Math.round(30 - absPos * 10);
        const op = Math.max(0, 1 - Math.max(0, absPos - 1.15) * 0.65);

        el.style.zIndex = String(z);
        el.style.opacity = String(op);
        el.style.pointerEvents = "auto";
        el.style.transform = `translate3d(${tx}%, ${ty}px, 0) scale(${scale}) rotate(${rot}deg)`;
      }
    },
    [total]
  );

  useEffect(() => {
    activeIdxRef.current = activeIdx;
    applyTransforms(0, true);
  }, [activeIdx, applyTransforms]);

  useEffect(() => {
    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
    };
  }, []);

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    dragActiveRef.current = true;
    startXRef.current = e.clientX;
    startYRef.current = e.clientY;
    lockAxisRef.current = null;
    dragXRef.current = 0;
    didDragRef.current = false;
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragActiveRef.current) return;
    const dx = e.clientX - startXRef.current;
    const dy = e.clientY - startYRef.current;

    if (!lockAxisRef.current) {
      if (Math.abs(dx) < 6 && Math.abs(dy) < 6) return;
      if (Math.abs(dy) > Math.abs(dx)) {
        lockAxisRef.current = "y";
        dragActiveRef.current = false;
        return;
      }
      lockAxisRef.current = "x";
      try {
        e.currentTarget.setPointerCapture(e.pointerId);
      } catch {}
    }

    if (lockAxisRef.current !== "x") return;
    if (Math.abs(dx) > 8) didDragRef.current = true;
    dragXRef.current = Math.max(-220, Math.min(220, dx));

    if (!rafRef.current) {
      rafRef.current = requestAnimationFrame(() => {
        rafRef.current = null;
        applyTransforms(dragXRef.current, false);
      });
    }
  };

  const finishDrag = () => {
    if (!dragActiveRef.current && lockAxisRef.current !== "x") return;
    dragActiveRef.current = false;
    lockAxisRef.current = null;
    if (rafRef.current) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }

    const finalDx = dragXRef.current;
    dragXRef.current = 0;

    if (finalDx <= -45) {
      const next = (activeIdxRef.current + 1) % total;
      activeIdxRef.current = next;
      applyTransforms(0, true);
      setActiveIdx(next);
    } else if (finalDx >= 45) {
      const next = (activeIdxRef.current - 1 + total) % total;
      activeIdxRef.current = next;
      applyTransforms(0, true);
      setActiveIdx(next);
    } else {
      applyTransforms(0, true);
    }
  };

  return (
    <div className="space-y-3 select-none">
      <SectionHeading title="Explore Moods" showArrow={false} hideLine />

      {/* 120fps Hardware-Composited Fanned Card Deck (no inner edge clip) */}
      <div
        className="relative -mx-4 sm:-mx-8 w-[calc(100%+2rem)] sm:w-[calc(100%+4rem)] h-[335px] sm:h-[365px] flex items-center justify-center overflow-x-clip overflow-y-visible touch-pan-y cursor-grab active:cursor-grabbing"
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={finishDrag}
        onPointerCancel={finishDrag}
      >
        {MOOD_DECK.map((mood, idx) => {
          const isCenter = idx === activeIdx;
          const thumbs = thumbnailsByMood[mood.id] || [];

          return (
            <div
              key={mood.id}
              ref={(el) => {
                cardRefs.current[idx] = el;
              }}
              onClick={() => {
                if (didDragRef.current) return;
                if (isCenter) {
                  onSelectMood(mood.id);
                } else {
                  setActiveIdx(idx);
                }
              }}
              style={{ willChange: "transform, opacity" }}
              className={`absolute w-[224px] sm:w-[260px] h-[292px] sm:h-[322px] rounded-[26px] border-2 border-[#1b0a12] bg-gradient-to-br ${mood.bg} text-[#fffafc] p-4 flex flex-col justify-between overflow-hidden select-none cursor-pointer ${
                isCenter
                  ? "shadow-[0_9px_0_#1b0a12,0_18px_36px_rgba(27,10,18,0.28)]"
                  : "shadow-[0_5px_0_#1b0a12,0_10px_22px_rgba(27,10,18,0.18)]"
              }`}
            >
              {/* Lightweight CSS radial accent glow (zero expensive CSS blur filter) */}
              <div
                aria-hidden="true"
                className="absolute inset-0 pointer-events-none"
                style={{
                  background: `radial-gradient(circle at 82% 16%, ${mood.accent}33 0%, transparent 55%)`,
                }}
              />

              {/* Subtle faded top poster strip with dark gradient mask (zero blur repaint) */}
              {thumbs[0]?.posterUrl && (
                <img
                  src={thumbs[0].posterUrl}
                  alt=""
                  aria-hidden="true"
                  draggable={false}
                  className="absolute inset-0 w-full h-full object-cover opacity-15 pointer-events-none"
                />
              )}

              {/* Fanned Hand of 3 Real Movie Thumbnails */}
              <div className="relative z-10 flex-1 flex items-center justify-center pt-2">
                {thumbs.length > 0 ? (
                  <div className="relative w-full h-40 flex items-center justify-center">
                    {thumbs.slice(0, 3).map((m, tIdx) => {
                      const fanTransform =
                        thumbs.length === 1
                          ? "translateX(0) rotate(0deg) scale(1.04)"
                          : thumbs.length === 2
                          ? tIdx === 0
                            ? "translateX(-22px) rotate(-8deg)"
                            : "translateX(22px) rotate(8deg)"
                          : tIdx === 0
                          ? "translateX(-42px) translateY(6px) rotate(-11deg) scale(0.92)"
                          : tIdx === 1
                          ? "translateX(0) translateY(-4px) rotate(0deg) scale(1.05)"
                          : "translateX(42px) translateY(6px) rotate(11deg) scale(0.92)";
                      const thumbZ = tIdx === 1 ? 20 : 10;

                      return (
                        <img
                          key={m.id}
                          src={m.posterUrl || ""}
                          alt={m.cleanTitle}
                          draggable={false}
                          style={{ transform: fanTransform, zIndex: thumbZ }}
                          className="absolute w-[80px] sm:w-[88px] h-[120px] sm:h-[130px] rounded-xl object-cover border-2 border-[#fffafc]/85 shadow-[0_8px_18px_rgba(0,0,0,0.42)]"
                        />
                      );
                    })}
                  </div>
                ) : (
                  <div className="w-24 h-32 rounded-xl border border-white/20 bg-white/10 flex items-center justify-center">
                    <Film className="w-7 h-7 text-[#ff4d7c]" />
                  </div>
                )}
              </div>

              {/* Clean Mood Title & Open CTA */}
              <div className="relative z-10 flex items-end justify-between gap-2 pt-2">
                <div className="min-w-0">
                  <h3 className="font-display text-2xl sm:text-[26px] leading-none tracking-wide text-[#fffafc]">
                    {mood.title}
                  </h3>
                  <p className="text-[11px] text-[#fffafc]/72 font-medium truncate mt-1">
                    {mood.subtitle}
                  </p>
                </div>

                {isCenter && (
                  <span className="px-3.5 py-1 rounded-full bg-[#fffafc] text-[#1b0a12] text-[10px] font-extrabold shrink-0 shadow-sm">
                    Explore
                  </span>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* Dot Indicators */}
      <div className="flex items-center justify-center gap-1.5">
        {MOOD_DECK.map((mood, idx) => (
          <button
            key={mood.id}
            type="button"
            onClick={() => setActiveIdx(idx)}
            aria-label={`Select ${mood.title}`}
            className={`h-2 rounded-full transition-all duration-300 cursor-pointer ${
              idx === activeIdx
                ? "w-6 bg-[#ff4d7c]"
                : "w-2 bg-[#1b0a12]/20 hover:bg-[#1b0a12]/45"
            }`}
          />
        ))}
      </div>
    </div>
  );
}
