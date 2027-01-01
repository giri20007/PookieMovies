"use client";

import React, { useState, useEffect, useMemo, useCallback, useRef } from "react";
import { useRouter } from "next/navigation";
import { Search, Film, X, Shuffle, Star, ArrowUpRight, Clock } from "lucide-react";
import { ProfileView } from "../components/ProfileView";
import { DownloadsView } from "../components/DownloadsView";

import { MovieMetadata } from "../types";
import {
  fetchCinemaSections,
  fetchCatalogMovies,
  fetchUnlimitedFeedBatch,
  getRoomSeedOffset,
  indexCatalogTitles,
  getInstantSuggestions,
  warmSiteSearchIndex,
  CinemaSectionsData,
} from "../lib/api";
import { NuvioHero } from "../components/NuvioHero";
import { MovieRow, MovieRowSkeleton } from "../components/MovieRow";
import { MovieCard } from "../components/MovieCard";
import { ContinueWatchingRow } from "../components/ContinueWatchingRow";
import { GenreTilesRow } from "../components/NuvioSpecialRows";
import { NuvioBottomNav } from "../components/NuvioBottomNav";
import { Pagination } from "../components/Pagination";
import { ScrollReveal, ScrollProgressBar } from "../components/ScrollReveal";
import { TravelingBow } from "../components/TravelingBow";
import { PookieMHeader, PookieMFooter } from "../components/PookieMBrand";
import { SectionHeading } from "../components/SectionHeading";
import { MediaTypeCapsule } from "../components/MediaTypeCapsule";
import { ExploreMoodsDeck } from "../components/ExploreMoodsDeck";
import { useWatchRoom } from "../context/RoomContext";
import { useAuth } from "../context/AuthContext";
import { ThemeToggle } from "../context/ThemeContext";

let _inMemorySections: CinemaSectionsData | null = null;
let _inMemorySectionsRoomId: string | null = null;

export default function StreamHomePage() {
  const { user } = useAuth();
  const {
    roomId,
    isHost,
    partnerName,
    sharedFeed,
    updateSharedFeed,
    catalogSnapshot,
    broadcastCatalog,
    isPageReload,
  } = useWatchRoom();
  const router = useRouter();
  const [catalogMovies, setCatalogMovies] = useState<MovieMetadata[]>([]);
  const [catalogType, setCatalogType] = useState<"all" | "movie" | "series">("all");
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(false);
  const [loading, setLoading] = useState(false);
  const [searchFocused, setSearchFocused] = useState(false);
  const [recentSearches, setRecentSearches] = useState<string[]>([]);
  const searchBoxRef = useRef<HTMLDivElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);

  const [sections, setSections] = useState<CinemaSectionsData | null>(() => _inMemorySections);
  const [sectionsLoading, setSectionsLoading] = useState(!_inMemorySections);
  const [isShuffling, setIsShuffling] = useState(false);

  // Home paginated Browse grid state
  const [browseItems, setBrowseItems] = useState<MovieMetadata[]>([]);
  const [browsePage, setBrowsePage] = useState(1);
  const [browseSeed, setBrowseSeed] = useState(() => Math.floor(Math.random() * 10));
  const [browseMode, setBrowseMode] = useState<"all" | "movie" | "series">("all");
  const [browseLoading, setBrowseLoading] = useState(false);
  const browseSectionRef = useRef<HTMLElement>(null);
  const heroBowRef = useRef<HTMLSpanElement>(null);
  const footerBowRef = useRef<HTMLSpanElement>(null);

  // Personalized Picks based on user's preferred genres
  const [forYouMovies, setForYouMovies] = useState<MovieMetadata[]>([]);
  const appliedCatalogTsRef = useRef<number>(0);
  const localLoadedRevisionRef = useRef<number>(0);
  const lastBroadcastedRevisionRef = useRef<number>(0);
  const reloadSeedNonceRef = useRef<number | null>(null);
  const reloadHandledRef = useRef<boolean>(false);

  const [activeTab, setActiveTab] = useState("home");
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedTag, setSelectedTag] = useState<string | null>(null);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const t = new URLSearchParams(window.location.search).get("tab");
    if (t && ["home", "search", "downloads", "library", "profile"].includes(t)) {
      setActiveTab(t);
    }
  }, []);

  if (isPageReload && reloadSeedNonceRef.current === null) {
    reloadSeedNonceRef.current = Date.now();
  }

  // If this device pulled Chrome Reload while in a room, sync a fresh shuffle nonce once
  useEffect(() => {
    if (!roomId || !isPageReload || reloadHandledRef.current) return;
    reloadHandledRef.current = true;
    const nextNonce = reloadSeedNonceRef.current || Date.now();
    _inMemorySections = null;
    updateSharedFeed({ shuffleNonce: nextNonce, browsePage: 1, heroIndex: 0 });
  }, [roomId, isPageReload, updateSharedFeed]);

  // Apply partner's exact catalog snapshot so both phones ALWAYS show identical movies & rows
  useEffect(() => {
    if (!roomId || !catalogSnapshot) return;
    if (catalogSnapshot.ts <= appliedCatalogTsRef.current) return;
    appliedCatalogTsRef.current = catalogSnapshot.ts;

    if (catalogSnapshot.sections) {
      _inMemorySections = catalogSnapshot.sections;
      _inMemorySectionsRoomId = roomId
        ? sharedFeed.shuffleNonce > 0
          ? `${roomId}_${sharedFeed.shuffleNonce}`
          : roomId
        : null;
      setSections(catalogSnapshot.sections);
      setSectionsLoading(false);
      setIsShuffling(false);
    }
    if (Array.isArray(catalogSnapshot.browseItems)) {
      setBrowseItems(catalogSnapshot.browseItems);
      setBrowseLoading(false);
    }
    if (catalogSnapshot.isReload) {
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  }, [roomId, catalogSnapshot, sharedFeed.shuffleNonce]);

  const roomFeedSeed = roomId
    ? sharedFeed.shuffleNonce > 0
      ? `${roomId}_${sharedFeed.shuffleNonce}`
      : roomId
    : null;
  const effectiveBrowsePage = roomId ? sharedFeed.browsePage : browsePage;
  const effectiveBrowseMode = roomId ? sharedFeed.browseMode : browseMode;
  const effectiveBrowseSeed = roomFeedSeed ? getRoomSeedOffset(roomFeedSeed) : browseSeed;

  const loadRandomSections = useCallback(
    async (forceRefresh = false) => {
      if (!forceRefresh && _inMemorySections && _inMemorySectionsRoomId === roomFeedSeed) {
        setSections(_inMemorySections);
        setSectionsLoading(false);
        return;
      }
      // If partner just delivered this room's catalog snapshot, avoid redundant conflicting fetch
      if (
        !forceRefresh &&
        roomId &&
        catalogSnapshot?.sections &&
        !isPageReload &&
        !isHost
      ) {
        setSections(catalogSnapshot.sections);
        setSectionsLoading(false);
        return;
      }
      setSectionsLoading(true);
      try {
        const data = await fetchCinemaSections(roomFeedSeed || undefined);
        if (data) {
          _inMemorySections = data;
          _inMemorySectionsRoomId = roomFeedSeed;
          setSections(data);
          localLoadedRevisionRef.current += 1;
        }
      } catch (err) {
        console.warn("Failed to load sections:", err);
      } finally {
        setSectionsLoading(false);
        setIsShuffling(false);
      }
    },
    [roomFeedSeed, roomId, catalogSnapshot, isPageReload, isHost]
  );

  useEffect(() => {
    loadRandomSections(false);
  }, [loadRandomSections]);

  // Load paginated Browse section at end of Home Page
  useEffect(() => {
    if (
      roomId &&
      !isHost &&
      !isPageReload &&
      catalogSnapshot?.browseItems &&
      catalogSnapshot.refreshId === sharedFeed.shuffleNonce &&
      catalogSnapshot.browsePage === effectiveBrowsePage &&
      catalogSnapshot.browseMode === effectiveBrowseMode
    ) {
      setBrowseItems(catalogSnapshot.browseItems);
      setBrowseLoading(false);
      return;
    }

    let cancelled = false;
    setBrowseLoading(true);

    fetchUnlimitedFeedBatch({
      page: effectiveBrowsePage - 1,
      seedOffset: effectiveBrowseSeed,
      mode: effectiveBrowseMode,
      seedStr: roomFeedSeed || undefined,
    })
      .then((batch) => {
        if (cancelled) return;
        const seen = new Set<string>();
        const unique = batch.filter((m) => {
          if (seen.has(m.id)) return false;
          seen.add(m.id);
          return true;
        });
        setBrowseItems(unique);
        localLoadedRevisionRef.current += 1;
      })
      .catch((err) => {
        console.warn("Failed to load browse page:", err);
      })
      .finally(() => {
        if (!cancelled) setBrowseLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [
    effectiveBrowsePage,
    effectiveBrowseSeed,
    effectiveBrowseMode,
    roomFeedSeed,
    roomId,
    isHost,
    isPageReload,
    catalogSnapshot,
    sharedFeed.shuffleNonce,
  ]);

  // Broadcast exact sections & browse list whenever host/local user loads fresh data (or partner connects)
  useEffect(() => {
    if (!roomId || !sections || sectionsLoading || browseLoading) return;
    if (localLoadedRevisionRef.current === 0) return;
    if (
      !isHost &&
      !isPageReload &&
      localLoadedRevisionRef.current === lastBroadcastedRevisionRef.current
    ) {
      return;
    }
    lastBroadcastedRevisionRef.current = localLoadedRevisionRef.current;
    broadcastCatalog({
      sections,
      browseItems,
      browsePage: effectiveBrowsePage,
      browseMode: effectiveBrowseMode,
      refreshId: sharedFeed.shuffleNonce,
      isReload: isPageReload,
    });
  }, [
    roomId,
    isHost,
    partnerName,
    sections,
    sectionsLoading,
    browseItems,
    browseLoading,
    effectiveBrowsePage,
    effectiveBrowseMode,
    sharedFeed.shuffleNonce,
    isPageReload,
    broadcastCatalog,
  ]);

  // Load personalized Picks For You row when user has chosen favorite genres
  const favGenresKey = (user?.preferences?.favoriteGenres || []).join(",");
  useEffect(() => {
    const genres = user?.preferences?.favoriteGenres || [];
    if (genres.length === 0) {
      setForYouMovies([]);
      return;
    }
    let cancelled = false;
    Promise.all(
      genres.slice(0, 2).map((g) => fetchCatalogMovies({ genre: g, type: "all", page: 1 }))
    )
      .then((results) => {
        if (cancelled) return;
        const combined = results.flatMap((r) => r.items || []);
        const seen = new Set<string>();
        const unique = combined.filter((m) => {
          if (!m?.id || seen.has(m.id)) return false;
          seen.add(m.id);
          return true;
        });
        setForYouMovies(unique.slice(0, 14));
      })
      .catch(() => {});

    return () => {
      cancelled = true;
    };
  }, [favGenresKey]);

  const handleShuffleAll = () => {
    setIsShuffling(true);
    _inMemorySections = null;
    if (roomId) {
      updateSharedFeed({ shuffleNonce: Date.now(), browsePage: 1, heroIndex: 0 });
    } else {
      loadRandomSections(true);
      setBrowseSeed(Math.floor(Math.random() * 14));
      setBrowsePage(1);
    }
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  useEffect(() => {
    if (typeof window === "undefined") return;
    const handleScroll = () => {
      try {
        sessionStorage.setItem("tgcloud_home_scroll", window.scrollY.toString());
      } catch {}
    };
    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  const isHomeView = activeTab === "home" && !searchQuery && !selectedTag;

  // Warm title index cache and load recent searches when Search opens
  useEffect(() => {
    if (activeTab !== "search" && !searchQuery) return;
    warmSiteSearchIndex().catch(() => {});
    try {
      const saved = JSON.parse(localStorage.getItem("pookiem_recent_searches") || "[]");
      if (Array.isArray(saved)) setRecentSearches(saved.slice(0, 6));
    } catch {}
  }, [activeTab, searchQuery]);

  // Close suggestions dropdown when tapping outside
  useEffect(() => {
    const onPointerDown = (e: MouseEvent | TouchEvent) => {
      if (searchBoxRef.current && !searchBoxRef.current.contains(e.target as Node)) {
        setSearchFocused(false);
      }
    };
    document.addEventListener("mousedown", onPointerDown);
    document.addEventListener("touchstart", onPointerDown, { passive: true });
    return () => {
      document.removeEventListener("mousedown", onPointerDown);
      document.removeEventListener("touchstart", onPointerDown);
    };
  }, []);

  const saveRecentSearch = useCallback((term: string) => {
    const clean = term.trim();
    if (!clean) return;
    setRecentSearches((prev) => {
      const next = [clean, ...prev.filter((t) => t.toLowerCase() !== clean.toLowerCase())].slice(
        0,
        6
      );
      try {
        localStorage.setItem("pookiem_recent_searches", JSON.stringify(next));
      } catch {}
      return next;
    });
  }, []);

  // Debounced multi-catalog + local-index catalog loader (with stale-request aborting)
  useEffect(() => {
    if (isHomeView || activeTab === "profile" || activeTab === "downloads") return;

    const qTrim = searchQuery.trim();
    const controller = new AbortController();

    // Show instant local suggestions immediately in results grid while backend searches deeper
    let hasInstant = false;
    if (qTrim && page === 1) {
      const instant = getInstantSuggestions(qTrim, [], catalogType, 30);
      if (instant.length > 0) {
        hasInstant = true;
        setCatalogMovies(instant);
        setLoading(false);
      } else {
        setCatalogMovies([]);
        setLoading(true);
      }
    } else {
      setLoading(true);
    }

    const delayMs = qTrim ? 210 : 0;
    const timer = window.setTimeout(async () => {
      if (!hasInstant) setLoading(true);
      try {
        const result = await fetchCatalogMovies({
          query: qTrim || undefined,
          genre: selectedTag || undefined,
          type: catalogType,
          page,
          signal: controller.signal,
        });
        if (!controller.signal.aborted) {
          setCatalogMovies(result.items);
          setHasMore(result.hasMore);
        }
      } catch (err: any) {
        if (err?.name !== "AbortError") {
          console.warn("Error fetching catalog:", err);
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    }, delayMs);

    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [isHomeView, activeTab, searchQuery, selectedTag, catalogType, page]);

  const heroMovies = useMemo(() => sections?.hero || [], [sections]);
  const dynamicRows = useMemo(() => sections?.rows || [], [sections]);

  // Index all loaded Home titles for 0ms single-letter search suggestions
  useEffect(() => {
    const pool = [...heroMovies, ...dynamicRows.flatMap((r) => r.movies), ...browseItems];
    if (pool.length > 0) indexCatalogTitles(pool);
  }, [heroMovies, dynamicRows, browseItems]);

  const trendingDiscoverPool = useMemo(() => {
    const seen = new Set<string>();
    const list: MovieMetadata[] = [];
    for (const m of [...heroMovies, ...dynamicRows.flatMap((r) => r.movies), ...browseItems]) {
      const key = `${m.type}_${m.id}`;
      if (!seen.has(key)) {
        seen.add(key);
        list.push(m);
      }
    }
    return list;
  }, [heroMovies, dynamicRows, browseItems]);

  const liveSuggestions = useMemo(() => {
    if (!searchQuery.trim()) return [];
    return getInstantSuggestions(
      searchQuery,
      [...trendingDiscoverPool, ...catalogMovies],
      catalogType,
      8
    );
  }, [searchQuery, trendingDiscoverPool, catalogMovies, catalogType]);

  // Restore scroll position on Back navigation
  const hasRestoredScrollRef = useRef(false);
  useEffect(() => {
    if (typeof window === "undefined" || hasRestoredScrollRef.current) return;
    if (dynamicRows.length === 0) return;

    try {
      const savedScroll = sessionStorage.getItem("tgcloud_home_scroll");
      if (savedScroll) {
        const targetY = parseInt(savedScroll, 10);
        if (!isNaN(targetY) && targetY > 0) {
          hasRestoredScrollRef.current = true;
          requestAnimationFrame(() => {
            window.scrollTo({ top: targetY, behavior: "instant" as any });
          });
        }
      }
    } catch {}
  }, [dynamicRows.length]);

  // Dynamic current page label in top capsule
  const currentPageLabel = selectedTag
    ? selectedTag
    : searchQuery || activeTab === "search"
    ? "Search"
    : activeTab === "downloads"
    ? "Downloads"
    : activeTab === "library"
    ? "Library"
    : activeTab === "profile"
    ? "Saved"
    : "Home";

  const currentBowPageKey = selectedTag
    ? `/:tag:${selectedTag}`
    : searchQuery || activeTab === "search"
    ? "/:search"
    : activeTab === "downloads"
    ? "/:downloads"
    : activeTab === "library"
    ? "/:library"
    : activeTab === "profile"
    ? "/:profile"
    : `/:home:p${effectiveBrowsePage}`;

  return (
    <div className="min-h-screen text-[#1b0a12] flex flex-col font-sans select-none pb-40 sm:pb-44">
      {/* Zero-re-render Scroll Progress Bar */}
      <ScrollProgressBar />

      {/* Traveling 🎀 Bow across all views on / */}
      <TravelingBow
        heroAnchorRef={heroBowRef}
        footerAnchorRef={footerBowRef}
        active={true}
        pageKey={currentBowPageKey}
      />

      {/* Refined Dark Ink Capsule Header */}
      <div className="fixed top-3.5 left-1/2 -translate-x-1/2 z-50 w-auto max-w-[95vw]">
        <div className="ink-capsule relative flex items-center gap-1.5 sm:gap-2 px-3 py-1.5 rounded-full">
          <div className="absolute inset-x-6 top-0 h-[1px] bg-gradient-to-r from-transparent via-white/30 to-transparent pointer-events-none" />
          {/* PkM Brand Button */}
          <button
            type="button"
            onClick={() => {
              setActiveTab("home");
              setSearchQuery("");
              setSelectedTag(null);
              window.scrollTo({ top: 0, behavior: "smooth" });
            }}
            className="px-2.5 py-0.5 rounded-full font-display text-lg sm:text-xl tracking-tight text-[#fffafc] hover:opacity-90 active:scale-95 transition-all"
            title="PookieM"
          >
            Pk<span className="pkm-logo-m-sm">M</span>
          </button>

          <div className="h-4 w-[1px] bg-[#fffafc]/15" />

          {/* Current Page Indicator Pill */}
          <span className="ink-capsule-pill px-3 py-1 rounded-full text-[#fffafc] font-mono text-[11px] font-bold uppercase tracking-wider">
            {currentPageLabel}
          </span>

          <button
            type="button"
            onClick={() => {
              setActiveTab("search");
              setSelectedTag(null);
              setSearchFocused(true);
              window.scrollTo({ top: 0, behavior: "smooth" });
              setTimeout(() => searchInputRef.current?.focus(), 80);
            }}
            aria-label="Search"
            className="p-2 rounded-full text-[#fffafc]/75 hover:text-[#fffafc] hover:bg-[#fffafc]/12 active:scale-90 transition-all"
          >
            <Search className="w-3.5 h-3.5" />
          </button>

          <button
            type="button"
            onClick={handleShuffleAll}
            title="Shuffle movies"
            aria-label="Shuffle"
            className="p-2 rounded-full text-[#fffafc]/75 hover:text-[#ff4d7c] hover:bg-[#fffafc]/12 active:scale-90 transition-all"
          >
            <Shuffle className={`w-3.5 h-3.5 ${isShuffling ? "animate-spin" : ""}`} />
          </button>

          <div className="h-4 w-[1px] bg-[#fffafc]/15" />

          <ThemeToggle variant="inline" />
        </div>
      </div>

      {/* Main Content */}
      <main className="flex-1 flex flex-col">
        {isHomeView ? (
          <div className="space-y-6 sm:space-y-10">
            <NuvioHero movies={heroMovies} bowAnchorRef={heroBowRef} />

            {!roomId && (
              <ScrollReveal>
                <ContinueWatchingRow />
              </ScrollReveal>
            )}

            {!roomId && forYouMovies.length > 0 && (
              <ScrollReveal delay={20}>
                <MovieRow
                  title="Picked For You"
                  movies={forYouMovies}
                  onSeeMore={() => {
                    const topGenre = user?.preferences?.favoriteGenres?.[0];
                    if (topGenre) setSelectedTag(topGenre);
                    else setActiveTab("library");
                    setPage(1);
                    window.scrollTo({ top: 0, behavior: "smooth" });
                  }}
                />
              </ScrollReveal>
            )}

            {sectionsLoading || dynamicRows.length === 0 ? (
              <>
                <MovieRowSkeleton title="Top 10" />
                <MovieRowSkeleton title="Trending" />
                <MovieRowSkeleton title="New Movies" />
                <MovieRowSkeleton title="Series" />
              </>
            ) : (
              dynamicRows.map((row, idx) => (
                <ScrollReveal key={row.id} delay={idx === 0 ? 30 : 60}>
                  <MovieRow
                    title={row.title}
                    movies={row.movies}
                    isNumberedRow={row.isNumbered}
                    onSeeMore={() => {
                      setActiveTab("library");
                      setPage(1);
                      window.scrollTo({ top: 0, behavior: "smooth" });
                    }}
                  />
                </ScrollReveal>
              ))
            )}

            <ScrollReveal delay={60}>
              <GenreTilesRow
                movies={[
                  ...heroMovies,
                  ...dynamicRows.flatMap((r) => r.movies),
                  ...browseItems,
                ]}
                onSelectTag={(tag) => {
                  setSelectedTag(tag);
                  setPage(1);
                  window.scrollTo({ top: 0, behavior: "smooth" });
                }}
              />
            </ScrollReveal>

            {/* Paginated Browse Section at End of Home Page */}
            <ScrollReveal delay={60}>
              <section
                ref={browseSectionRef}
                className="max-w-7xl mx-auto w-full px-4 sm:px-8 pt-4 space-y-6"
              >
                <div className="flex items-center justify-between gap-3 pb-3 border-b-2 border-[#1b0a12]/10">
                  <SectionHeading title="Browse All" showArrow={false} hideLine={true} />

                  <MediaTypeCapsule
                    value={effectiveBrowseMode}
                    onChange={(nextMode) => {
                      if (roomId) {
                        updateSharedFeed({ browseMode: nextMode, browsePage: 1 });
                      } else {
                        setBrowseMode(nextMode);
                        setBrowsePage(1);
                      }
                    }}
                  />
                </div>

                {browseLoading ? (
                  <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-4 sm:gap-6">
                    {Array.from({ length: 12 }).map((_, i) => (
                      <div
                        key={`skel_${i}`}
                        className="aspect-[2/3] rounded-[20px] skeleton-shimmer border-2 border-[#1b0a12]/15"
                      />
                    ))}
                  </div>
                ) : (
                  <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-4 sm:gap-6">
                    {browseItems.map((movie) => (
                      <div key={`${movie.type}_${movie.id}`} className="flex justify-center">
                        <MovieCard movie={movie} />
                      </div>
                    ))}
                  </div>
                )}

                <Pagination
                  currentPage={effectiveBrowsePage}
                  totalPages={20}
                  onPageChange={(p) => {
                    if (roomId) {
                      updateSharedFeed({ browsePage: p });
                    } else {
                      setBrowsePage(p);
                    }
                    browseSectionRef.current?.scrollIntoView({ behavior: "smooth" });
                  }}
                />
              </section>
            </ScrollReveal>

            {/* Large Centered PookieM Footer (Landing target for traveling 🎀) */}
            <PookieMFooter bowAnchorRef={footerBowRef} />
          </div>
        ) : activeTab === "downloads" && !searchQuery && !selectedTag ? (
          <section className="max-w-7xl mx-auto w-full px-4 sm:px-8 pt-20 sm:pt-24 pb-8 space-y-6">
            <PookieMHeader bowAnchorRef={heroBowRef} />

            <DownloadsView />

            <PookieMFooter bowAnchorRef={footerBowRef} />
          </section>
        ) : activeTab === "profile" && !searchQuery && !selectedTag ? (
          <section className="max-w-7xl mx-auto w-full px-4 sm:px-8 pt-20 sm:pt-24 pb-8 space-y-6">
            <PookieMHeader bowAnchorRef={heroBowRef} />

            <ProfileView />

            <PookieMFooter bowAnchorRef={footerBowRef} />
          </section>
        ) : (
          <section className="max-w-7xl mx-auto w-full px-4 sm:px-8 pt-20 sm:pt-24 pb-8 space-y-6">
            <PookieMHeader bowAnchorRef={heroBowRef} />

            {(activeTab === "search" || searchQuery || selectedTag) && (
              <div ref={searchBoxRef} className="relative max-w-4xl mx-auto w-full">
                <div className="flex items-center gap-2 bg-[#fffafc] border-2 border-[#1b0a12] shadow-grab rounded-full px-4 py-2">
                  <Search className="w-4 h-4 text-[#1b0a12]/60 shrink-0" />
                  <input
                    ref={searchInputRef}
                    type="text"
                    value={searchQuery}
                    onFocus={() => setSearchFocused(true)}
                    onChange={(e) => {
                      setSearchQuery(e.target.value);
                      setSearchFocused(true);
                      setPage(1);
                    }}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") {
                        saveRecentSearch(searchQuery);
                        setSearchFocused(false);
                      } else if (e.key === "Escape") {
                        setSearchFocused(false);
                      }
                    }}
                    placeholder="Type any letter or title (e.g. L, Leo 2023)..."
                    className="w-full bg-transparent text-xs sm:text-sm font-medium text-[#1b0a12] placeholder-[#1b0a12]/45 focus:outline-none"
                  />

                  {(searchQuery || selectedTag) && (
                    <button
                      type="button"
                      onClick={() => {
                        if (searchQuery) {
                          setSearchQuery("");
                          setPage(1);
                          setSearchFocused(true);
                          setTimeout(() => searchInputRef.current?.focus(), 20);
                        } else {
                          setSelectedTag(null);
                          setPage(1);
                          if (activeTab !== "search") setActiveTab("home");
                          setSearchFocused(false);
                        }
                      }}
                      className="w-7 h-7 rounded-full bg-[#1b0a12] text-[#fffafc] hover:bg-[#ff4d7c] flex items-center justify-center transition-colors shrink-0"
                      aria-label="Clear search"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>

                {/* Instant Movie / Series Suggestions Dropdown */}
                {searchFocused &&
                  ((searchQuery.trim().length > 0 && liveSuggestions.length > 0) ||
                    !searchQuery.trim()) && (
                    <div className="absolute left-0 right-0 mt-2 bg-[#fffafc] border-2 border-[#1b0a12] rounded-3xl shadow-grab-lg overflow-hidden z-50 max-h-[65vh] overflow-y-auto">
                      {searchQuery.trim().length > 0 ? (
                        <div className="divide-y divide-[#1b0a12]/10">
                          {liveSuggestions.map((item) => (
                            <div
                              key={`sug_${item.type}_${item.id}`}
                              className="flex items-center gap-3 px-3.5 py-2.5 hover:bg-[#fcebf1] transition-colors cursor-pointer group"
                              onClick={() => {
                                saveRecentSearch(
                                  item.year
                                    ? `${item.cleanTitle} ${item.year}`
                                    : item.cleanTitle
                                );
                                setSearchFocused(false);
                                try {
                                  sessionStorage.setItem(
                                    `tgcloud_active_movie_${item.id}`,
                                    JSON.stringify(item)
                                  );
                                } catch {}
                                router.push(
                                  `/movie/${encodeURIComponent(item.id)}?type=${
                                    item.type || "movie"
                                  }`
                                );
                              }}
                            >
                              {item.posterUrl ? (
                                <img
                                  src={item.posterUrl}
                                  alt={item.cleanTitle}
                                  className="w-9 h-12 rounded-lg object-cover border border-[#1b0a12] shrink-0 bg-[#1b0a12]"
                                  loading="lazy"
                                />
                              ) : (
                                <div className="w-9 h-12 rounded-lg border border-[#1b0a12] bg-[#fcebf1] flex items-center justify-center shrink-0">
                                  <Film className="w-4 h-4 text-[#ff4d7c]" />
                                </div>
                              )}

                              <div className="min-w-0 flex-1">
                                <p className="text-xs sm:text-sm font-bold text-[#1b0a12] truncate group-hover:text-[#ff4d7c] transition-colors">
                                  {item.cleanTitle}
                                  {item.year ? (
                                    <span className="font-mono text-[11px] text-[#1b0a12]/60 ml-1.5">
                                      {item.year}
                                    </span>
                                  ) : null}
                                </p>
                                <div className="flex items-center gap-2 mt-0.5">
                                  <span className="px-1.5 py-[1px] rounded bg-[#1b0a12] text-[#fffafc] font-mono text-[9px] font-bold uppercase">
                                    {item.type === "series" ? "Series" : "Movie"}
                                  </span>
                                  {item.rating > 0 && item.rating <= 9.5 && (
                                    <span className="inline-flex items-center gap-0.5 font-mono text-[10px] font-bold text-[#1b0a12]/70">
                                      <Star className="w-3 h-3 fill-[#ff4d7c] text-[#ff4d7c]" />
                                      {item.rating.toFixed(1)}
                                    </span>
                                  )}
                                  {item.genres?.length > 0 && (
                                    <span className="font-mono text-[10px] text-[#1b0a12]/50 truncate">
                                      {item.genres.slice(0, 2).join(" · ")}
                                    </span>
                                  )}
                                </div>
                              </div>

                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  const nextText = item.cleanTitle;
                                  setSearchQuery(nextText);
                                  saveRecentSearch(nextText);
                                  setSearchFocused(false);
                                  setPage(1);
                                }}
                                className="p-1.5 rounded-full hover:bg-[#1b0a12] hover:text-[#fffafc] text-[#1b0a12]/50 shrink-0 transition-colors"
                                aria-label="Fill search query"
                                title="Search this title"
                              >
                                <ArrowUpRight className="w-4 h-4" />
                              </button>
                            </div>
                          ))}
                        </div>
                      ) : (
                        <div className="p-3.5 space-y-3">
                          {recentSearches.length > 0 && (
                            <div className="space-y-2">
                              <div className="flex items-center justify-between px-1">
                                <span className="font-mono text-[10px] font-bold uppercase text-[#1b0a12]/60 flex items-center gap-1">
                                  <Clock className="w-3 h-3 text-[#ff4d7c]" />
                                  Recent Searches
                                </span>
                                <button
                                  type="button"
                                  onClick={() => {
                                    setRecentSearches([]);
                                    try {
                                      localStorage.removeItem("pookiem_recent_searches");
                                    } catch {}
                                  }}
                                  className="font-mono text-[10px] font-bold text-[#ff4d7c] hover:underline"
                                >
                                  Clear
                                </button>
                              </div>
                              <div className="flex flex-wrap gap-1.5">
                                {recentSearches.map((term) => (
                                  <button
                                    key={term}
                                    type="button"
                                    onClick={() => {
                                      setSearchQuery(term);
                                      saveRecentSearch(term);
                                      setSearchFocused(false);
                                      setPage(1);
                                    }}
                                    className="px-3 py-1 rounded-full bg-[#fcebf1] hover:bg-[#ff4d7c] hover:text-[#fffafc] border border-[#1b0a12] text-xs font-bold transition-colors"
                                  >
                                    {term}
                                  </button>
                                ))}
                              </div>
                            </div>
                          )}

                          <div className="space-y-2">
                            <span className="font-mono text-[10px] font-bold uppercase text-[#1b0a12]/60 flex items-center gap-1 px-1">
                              <Search className="w-3 h-3 text-[#ff4d7c]" />
                              Trending Searches
                            </span>
                            <div className="flex flex-wrap gap-1.5">
                              {(trendingDiscoverPool.length > 0
                                ? trendingDiscoverPool.slice(0, 6).map((m) => m.cleanTitle)
                                : ["Leo 2023", "Interstellar", "Dune", "Stranger Things", "Inception", "Pushpa"]
                              ).map((term) => (
                                <button
                                  key={`tr_${term}`}
                                  type="button"
                                  onClick={() => {
                                    setSearchQuery(term);
                                    saveRecentSearch(term);
                                    setSearchFocused(false);
                                    setPage(1);
                                  }}
                                  className="px-3 py-1 rounded-full bg-[#fffafc] hover:bg-[#1b0a12] hover:text-[#fffafc] border border-[#1b0a12] text-xs font-bold transition-colors"
                                >
                                  {term}
                                </button>
                              ))}
                            </div>
                          </div>
                        </div>
                      )}
                    </div>
                  )}
              </div>
            )}

            {activeTab === "search" && !searchQuery.trim() && !selectedTag && (
              <ExploreMoodsDeck
                poolMovies={trendingDiscoverPool}
                onSelectMood={(mood) => {
                  setSelectedTag(mood);
                  setSearchQuery("");
                  setSearchFocused(false);
                  setPage(1);
                }}
              />
            )}

            <>
              <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b-2 border-[#1b0a12]/10">
                <div className="min-w-0">
                  <SectionHeading
                    key={
                      selectedTag ||
                      (searchQuery ? `res-${searchQuery}` : activeTab === "search" ? "latest-trending" : "library")
                    }
                    title={
                      selectedTag
                        ? selectedTag
                        : searchQuery
                        ? `Results for "${searchQuery}"`
                        : activeTab === "search"
                        ? "Latest & Trending"
                        : "Library"
                    }
                    showArrow={false}
                    hideLine
                  />
                </div>

                <div className="flex items-center gap-2">
                  <MediaTypeCapsule
                    value={catalogType}
                    onChange={(nextType) => {
                      setCatalogType(nextType);
                      setPage(1);
                    }}
                  />
                </div>
              </div>

              {loading ? (
                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-4 sm:gap-6 py-8">
                  {Array.from({ length: 12 }).map((_, i) => (
                    <div
                      key={i}
                      className="aspect-[2/3] rounded-[20px] skeleton-shimmer border-2 border-[#1b0a12]/15"
                    />
                  ))}
                </div>
              ) : catalogMovies.length === 0 ? (
                <div className="text-center py-20 space-y-3 grab-card max-w-md mx-auto p-8">
                  <Film className="w-12 h-12 text-[#ff4d7c] mx-auto" />
                  <h3 className="text-lg font-bold text-[#1b0a12]">No titles found</h3>
                  <p className="text-xs text-[#1b0a12]/65">
                    Try searching for another movie, series, or genre.
                  </p>
                </div>
              ) : (
                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-4 sm:gap-6">
                  {catalogMovies.map((movie) => (
                    <div key={`${movie.type}_${movie.id}`} className="flex justify-center">
                      <MovieCard movie={movie} />
                    </div>
                  ))}
                </div>
              )}

              {!loading && catalogMovies.length > 0 && (page > 1 || hasMore) && (
                <Pagination
                  currentPage={page}
                  totalPages={hasMore ? page + 1 : page}
                  onPageChange={(p) => {
                    setPage(p);
                    window.scrollTo({ top: 0, behavior: "smooth" });
                  }}
                />
              )}
            </>

            <PookieMFooter bowAnchorRef={footerBowRef} />
          </section>
        )}
      </main>

      <NuvioBottomNav
        activeTab={activeTab}
        onSelectTab={(tab) => {
          setActiveTab(tab);
          setSearchQuery("");
          setSelectedTag(null);
          setSearchFocused(false);
          setPage(1);
          window.scrollTo({ top: 0, behavior: "smooth" });
        }}
        onOpenSearch={() => {
          setActiveTab("search");
          setSelectedTag(null);
          setSearchFocused(true);
          window.scrollTo({ top: 0, behavior: "smooth" });
          setTimeout(() => searchInputRef.current?.focus(), 80);
        }}
      />
    </div>
  );
}
