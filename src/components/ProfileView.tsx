"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  Bookmark,
  LogOut,
  Play,
  Settings,
  SlidersHorizontal,
  Trash2,
} from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { useWatchRoom } from "../context/RoomContext";
import { AuthFormPanel } from "./AuthModal";
import { UserAvatarBadge } from "./OnboardingModal";
import { ProfileRoomCard } from "./ProfileRoomCard";
import { MovieCard } from "./MovieCard";
import { SectionHeading } from "./SectionHeading";
import { MediaTypeCapsule } from "./MediaTypeCapsule";
import { WatchProgressItem } from "./ContinueWatchingRow";
import { useLongPressReveal } from "../hooks/useLongPressReveal";

function formatWatchHours(totalSeconds: number): string {
  if (!totalSeconds || totalSeconds <= 0) return "0h";
  const hours = totalSeconds / 3600;
  if (hours >= 10) return `${Math.round(hours)}h`;
  if (hours >= 0.1) return `${hours.toFixed(1).replace(/\.0$/, "")}h`;
  const mins = Math.max(1, Math.round(totalSeconds / 60));
  return `${mins}m`;
}

export function ProfileView() {
  const {
    user,
    loading,
    openEditProfileModal,
    openPreferencesModal,
    logout,
    toggleWatchlist,
  } = useAuth();
  const { roomId, partnerName } = useWatchRoom();

  const [watchlistFilter, setWatchlistFilter] = useState<"all" | "movie" | "series">("all");
  const [continueItems, setContinueItems] = useState<WatchProgressItem[]>([]);
  const [localWatchSec, setLocalWatchSec] = useState<number>(0);
  const {
    activeId: activeWatchlistDeleteId,
    setActiveId: setActiveWatchlistDeleteId,
    getCardProps: getWatchlistCardProps,
  } = useLongPressReveal("wl");

  useEffect(() => {
    if (typeof window === "undefined") return;
    try {
      const stored = localStorage.getItem("tgstream_watch_progress");
      let progressFallbackSec = 0;
      if (stored) {
        const parsed: WatchProgressItem[] = JSON.parse(stored);
        const valid = parsed
          .filter((p) => p.currentTime > 15 && p.progressPercent < 95)
          .sort((a, b) => b.updatedAt - a.updatedAt);
        setContinueItems(valid);
        progressFallbackSec = parsed.reduce(
          (sum, p) => sum + (Number(p.currentTime) || 0),
          0
        );
      }
      const savedSec = Number(localStorage.getItem("pookiem_watch_seconds") || "0");
      setLocalWatchSec(Math.max(savedSec, progressFallbackSec));
    } catch {}
  }, []);

  const savedMovies = user?.watchlist || [];

  const filteredWatchlist = useMemo(() => {
    if (watchlistFilter === "all") return savedMovies;
    return savedMovies.filter((m) => m.type === watchlistFilter);
  }, [savedMovies, watchlistFilter]);

  if (loading && !user) {
    return (
      <div className="space-y-6">
        <div className="rounded-[28px] bg-[#fffafc] border border-[#1b0a12]/10 shadow-[0_14px_40px_rgba(27,10,18,0.06)] p-5 sm:p-7 max-w-2xl mx-auto w-full animate-pulse space-y-5">
          <div className="flex items-center gap-4">
            <div className="w-16 h-16 rounded-full bg-[#f5eef1]" />
            <div className="space-y-2 flex-1">
              <div className="h-5 w-36 rounded-lg bg-[#f5eef1]" />
              <div className="h-3.5 w-48 rounded-lg bg-[#f5eef1]" />
            </div>
          </div>
          <div className="border-t border-[#1b0a12]/10" />
          <div className="grid grid-cols-3 gap-4 py-1">
            <div className="h-10 rounded-xl bg-[#f5eef1]" />
            <div className="h-10 rounded-xl bg-[#f5eef1]" />
            <div className="h-10 rounded-xl bg-[#f5eef1]" />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="h-11 rounded-full bg-[#f5eef1]" />
            <div className="h-11 rounded-full bg-[#f5eef1]" />
          </div>
        </div>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="py-4 sm:py-8">
        <AuthFormPanel embedded />
      </div>
    );
  }

  const totalWatchSeconds = Math.max(user.watchSeconds || 0, localWatchSec);

  return (
    <div className="space-y-7">
      {/* Clean Profile Card matching reference layout */}
      <div className="rounded-[28px] bg-[#fffafc] border border-[#1b0a12]/10 shadow-[0_14px_40px_rgba(27,10,18,0.06)] p-5 sm:p-7 max-w-2xl mx-auto w-full">
        {/* Top Row: Avatar + Name/Bio + Settings Gear */}
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-center gap-4 min-w-0">
            <UserAvatarBadge
              name={user.name}
              avatarUrl={user.avatarUrl}
              avatarBg={user.avatarBg}
              avatarIcon={user.avatarIcon}
              size="lg"
            />
            <div className="min-w-0 space-y-0.5">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-xl sm:text-2xl font-extrabold text-[#1b0a12] tracking-tight truncate">
                  {user.name}
                </h2>
                {roomId && (
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-[#ff4d7c] text-[#fffafc] font-mono text-[10px] font-bold">
                    <span className="w-1.5 h-1.5 rounded-full bg-[#fffafc] animate-pulse" />
                    {partnerName ? `${roomId} · ${partnerName}` : roomId}
                  </span>
                )}
              </div>
              <p className="text-xs sm:text-sm text-[#1b0a12]/55 truncate">
                {user.bio ? user.bio : user.email}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={openPreferencesModal}
            aria-label="Preferences"
            title="Watch Preferences"
            className="w-10 h-10 rounded-full border border-[#1b0a12]/12 hover:border-[#1b0a12]/35 bg-[#fffafc] hover:bg-[#f5eef1] text-[#1b0a12] flex items-center justify-center shrink-0 transition-colors"
          >
            <Settings className="w-[18px] h-[18px]" />
          </button>
        </div>

        {/* Hairline Divider */}
        <div className="my-5 border-t border-[#1b0a12]/10" />

        {/* 3-Column Stats Row: Saved | Rooms | Watch Hrs */}
        <div className="grid grid-cols-3 divide-x divide-[#1b0a12]/10 text-center py-0.5">
          <button
            type="button"
            onClick={() => {
              document
                .getElementById("profile-watchlist-section")
                ?.scrollIntoView({ behavior: "smooth" });
            }}
            className="px-2 hover:opacity-75 transition-opacity"
          >
            <div className="text-xl sm:text-2xl font-extrabold text-[#1b0a12] leading-tight">
              {savedMovies.length}
            </div>
            <div className="text-xs font-medium text-[#1b0a12]/55 mt-0.5">Saved</div>
          </button>

          <div className="px-2">
            <div className="text-xl sm:text-2xl font-extrabold text-[#1b0a12] leading-tight">
              {user.roomsCreatedCount ?? 0}
            </div>
            <div className="text-xs font-medium text-[#1b0a12]/55 mt-0.5">Rooms</div>
          </div>

          <div className="px-2">
            <div className="text-xl sm:text-2xl font-extrabold text-[#1b0a12] leading-tight">
              {formatWatchHours(totalWatchSeconds)}
            </div>
            <div className="text-xs font-medium text-[#1b0a12]/55 mt-0.5">Watch Hrs</div>
          </div>
        </div>

        {/* Bottom Actions: Edit Profile | Sign Out */}
        <div className="mt-6 grid grid-cols-2 gap-3">
          <button
            type="button"
            onClick={openEditProfileModal}
            className="h-11 rounded-full border border-[#1b0a12] bg-[#fffafc] hover:bg-[#f5eef1] text-xs sm:text-sm font-semibold text-[#1b0a12] inline-flex items-center justify-center gap-2 transition-colors"
          >
            <SlidersHorizontal className="w-4 h-4 text-[#ff4d7c]" />
            <span>Edit Profile</span>
          </button>
          <button
            type="button"
            onClick={logout}
            className="h-11 rounded-full bg-[#1b0a12] hover:bg-[#ff4d7c] text-[#fffafc] text-xs sm:text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors"
          >
            <LogOut className="w-4 h-4" />
            <span>Sign Out</span>
          </button>
        </div>
      </div>

      {/* Watch Together Room Controls */}
      <ProfileRoomCard />

      {/* Continue Watching (if active progress exists) */}
      {continueItems.length > 0 && (
        <div className="space-y-3.5">
          <SectionHeading title="Continue Watching" showArrow={false} />
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {continueItems.slice(0, 3).map((item) => (
              <Link
                key={item.id}
                href={`/movie/${item.id}?resume=1`}
                className="rounded-2xl bg-[#fffafc] border border-[#1b0a12]/10 shadow-[0_8px_24px_rgba(27,10,18,0.04)] p-3 flex items-center gap-3.5 hover:-translate-y-0.5 transition-transform"
              >
                <div className="relative w-24 aspect-[16/10] rounded-xl overflow-hidden bg-[#1b0a12] shrink-0">
                  {item.backdropUrl || item.posterUrl ? (
                    <img
                      src={item.backdropUrl || item.posterUrl || ""}
                      alt={item.cleanTitle}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center">
                      <Play className="w-4 h-4 text-[#ff4d7c]" />
                    </div>
                  )}
                  <div className="absolute bottom-0 inset-x-0 h-1 bg-[#1b0a12]/40">
                    <div
                      className="h-full bg-[#ff4d7c]"
                      style={{
                        width: `${Math.min(100, Math.max(4, item.progressPercent))}%`,
                      }}
                    />
                  </div>
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-xs font-semibold text-[#1b0a12] truncate">
                    {item.cleanTitle}
                  </p>
                  <p className="text-[11px] text-[#1b0a12]/50 mt-0.5">
                    {Math.round(item.progressPercent)}% watched
                  </p>
                </div>
              </Link>
            ))}
          </div>
        </div>
      )}

      {/* Watchlist Section */}
      <div id="profile-watchlist-section" className="space-y-5">
        <div className="flex items-center justify-between gap-3">
          <SectionHeading title="Watchlist" showArrow={false} hideLine={true} />

          {savedMovies.length > 0 && (
            <MediaTypeCapsule
              value={watchlistFilter}
              onChange={setWatchlistFilter}
            />
          )}
        </div>

        {filteredWatchlist.length === 0 ? (
          <div className="rounded-3xl bg-[#fffafc] border border-[#1b0a12]/10 p-8 text-center space-y-2 max-w-md mx-auto">
            <Bookmark className="w-8 h-8 text-[#ff4d7c] mx-auto" />
            <h3 className="text-base font-bold text-[#1b0a12]">
              {savedMovies.length === 0 ? "Nothing saved yet" : `No saved ${watchlistFilter}s`}
            </h3>
            <p className="text-xs text-[#1b0a12]/55">
              Tap Save on any movie or series to keep it synced here.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-4 sm:gap-6">
            {filteredWatchlist.map((movie) => {
              const isDeleteVisible = activeWatchlistDeleteId === movie.id;
              return (
                <div
                  key={movie.id}
                  {...getWatchlistCardProps(movie.id)}
                  className={`relative group/saved flex justify-center select-none transition-transform duration-200 ${
                    isDeleteVisible ? "scale-[0.97]" : ""
                  }`}
                >
                  <MovieCard movie={movie} />
                  {isDeleteVisible && (
                    <button
                      type="button"
                      data-lp-delete="true"
                      onClick={(e) => {
                        e.preventDefault();
                        e.stopPropagation();
                        setActiveWatchlistDeleteId(null);
                        toggleWatchlist(movie);
                      }}
                      title="Remove from Watchlist"
                      aria-label={`Remove ${movie.cleanTitle} from Watchlist`}
                      className="absolute top-2.5 right-2.5 z-20 w-7 h-7 sm:w-8 sm:h-8 rounded-full bg-[#fffafc] hover:bg-[#ff4d7c] text-[#1b0a12] hover:text-[#fffafc] border border-[#1b0a12] active:scale-75 flex items-center justify-center transition-all duration-200 shadow-md cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
