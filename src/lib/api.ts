import {
  MovieMetadata,
  StremioMeta,
  StremioStream,
  StremioSubtitle,
  StreamingQualityOption,
} from "../types";

export interface DynamicRow {
  id: string;
  title: string;
  movies: MovieMetadata[];
  isNumbered?: boolean;
}

export interface CinemaSectionsData {
  hero: MovieMetadata[];
  rows: DynamicRow[];
}

const RANDOM_GENRES = [
  "Action",
  "Thriller",
  "Sci-Fi",
  "Comedy",
  "Crime",
  "Adventure",
  "Drama",
  "Mystery",
  "Horror",
  "Fantasy",
  "Romance",
];

function hashSeed(str: string): number {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function createRng(seedStr?: string): () => number {
  if (!seedStr) return Math.random;
  let a = hashSeed(seedStr) || 1;
  return function () {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function getRoomSeedOffset(roomId?: string | null): number {
  if (!roomId) return Math.floor(Math.random() * 10);
  return hashSeed(roomId) % 10;
}

function shuffleArray<T>(list: T[], rng: () => number = Math.random): T[] {
  const arr = [...list];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

function randomSkip(maxPages: number = 14, rng: () => number = Math.random): number {
  return Math.floor(rng() * maxPages) * 15;
}

// Resolution/format tags must come from the actual filename, never from a
// stream/addon name or title that may mention another quality. In
// particular DS4K is a downscale tag (usually a 1080p file), not 4K, so it
// must never produce a "4K UHD" badge.
function parseResolutionBadge(text: string): string | null {
  const upper = text.toUpperCase().replace(/DS4K/g, " ");
  const candidates: Array<{ index: number; badge: string }> = [];
  const patterns: Array<{ re: RegExp; badge: string }> = [
    { re: /(^|[^A-Z0-9])(2160P?|4K|UHD)(?=[^A-Z0-9]|$)/g, badge: "4K UHD" },
    { re: /(^|[^A-Z0-9])1080P?(?=[^A-Z0-9]|$)/g, badge: "1080p" },
    { re: /(^|[^A-Z0-9])720P?(?=[^A-Z0-9]|$)/g, badge: "720p" },
    { re: /(^|[^A-Z0-9])480P?(?=[^A-Z0-9]|$)/g, badge: "480p" },
    { re: /(^|[^A-Z0-9])360P?(?=[^A-Z0-9]|$)/g, badge: "360p" },
  ];
  for (const { re, badge } of patterns) {
    let m: RegExpExecArray | null;
    while ((m = re.exec(upper)) !== null) {
      candidates.push({ index: m.index + m[1].length, badge });
    }
  }
  if (candidates.length === 0) return null;
  // The first resolution token in the filename is the file's resolution.
  candidates.sort((a, b) => a.index - b.index);
  return candidates[0].badge;
}

export function parseQualityBadge(text: string): string {
  return parseResolutionBadge(text) || "HD";
}

// Dynamic-range / source tags, exactly as named in the filename:
// DV or DoVi (Dolby Vision) -> DV, HDR10+/HDR10P/HDR10/HDR -> HDR,
// DS4K -> DS4K, SDR -> SDR.
export function parseFormatTags(text: string): string[] {
  const upper = text.toUpperCase();
  const tags: string[] = [];
  if (/(^|[^A-Z0-9])(DV|DOVI|DOLBY[ ._-]*VISION)(?=[^A-Z0-9]|$)/.test(upper)) {
    tags.push("DV");
  }
  if (/(^|[^A-Z0-9])HDR(?:10(?:\+|P)?)?(?=[^A-Z0-9]|$)/.test(upper)) {
    tags.push("HDR");
  }
  if (/(^|[^A-Z0-9])DS4K(?=[^A-Z0-9]|$)/.test(upper)) {
    tags.push("DS4K");
  }
  if (/(^|[^A-Z0-9])SDR(?=[^A-Z0-9]|$)/.test(upper)) {
    tags.push("SDR");
  }
  return tags;
}

function parseAudioBadges(text: string): string[] {
  const badges: string[] = [];
  const upper = text.toUpperCase();
  const langs = [
    "HINDI",
    "ENGLISH",
    "TAMIL",
    "TELUGU",
    "MALAYALAM",
    "KANNADA",
    "JAPANESE",
    "KOREAN",
    "SPANISH",
  ];
  for (const lang of langs) {
    if (upper.includes(lang)) {
      badges.push(lang.charAt(0) + lang.slice(1).toLowerCase());
    }
  }
  if (upper.includes("ATMOS")) badges.push("Atmos");
  else if (upper.includes("TRUEHD")) badges.push("TrueHD");
  else if (upper.includes("DDP") || upper.includes("DD+")) badges.push("DD+");
  return badges.slice(0, 4);
}

function parseCodec(text: string): string {
  const upper = text.toUpperCase();
  if (upper.includes("X265") || upper.includes("H.265") || upper.includes("HEVC")) return "H.265";
  if (upper.includes("X264") || upper.includes("H.264") || upper.includes("AVC")) return "H.264";
  if (upper.includes("AV1")) return "AV1";
  return "H.264";
}

export function stremioMetaToMovie(
  meta: StremioMeta,
  fallbackType: "movie" | "series" = "movie"
): MovieMetadata {
  const type = meta.type || fallbackType;
  const rawRating =
    typeof meta.imdbRating === "number"
      ? meta.imdbRating
      : parseFloat(String(meta.imdbRating || "0")) || 0;
  // Suspicious / fake-looking ratings (10.0, 9.8, >9.5) and missing
  // ratings are hidden (0), never invented or capped to a fake number.
  const ratingNum = rawRating > 0 && rawRating <= 9.5 ? rawRating : 0;
  const year = meta.year || (meta.releaseInfo ? String(meta.releaseInfo).slice(0, 4) : null);

  const rawTitle = String(meta.name || (meta as any).title || "").trim();
  const safeTitle =
    rawTitle && !/^untitled$/i.test(rawTitle) ? rawTitle : "Untitled";

  return {
    id: meta.id,
    type,
    cleanTitle: safeTitle,
    year,
    resolutionBadge: "",
    audioBadges: [],
    genres: Array.isArray(meta.genres) ? meta.genres : [],
    runtimeFormatted: meta.runtime || "",
    rating: ratingNum,
    ageRating: "PG-13",
    overview: meta.description || "",
    cast: Array.isArray(meta.cast) ? meta.cast : [],
    director: Array.isArray(meta.director) ? meta.director.join(", ") : "",
    posterBg: "linear-gradient(135deg, #2b1320 0%, #1b0a12 100%)",
    backdropBg: "linear-gradient(135deg, #2b1320 0%, #1b0a12 100%)",
    posterUrl: meta.poster || null,
    backdropUrl: meta.background || meta.poster || null,
    logoUrl: meta.logo || null,
    tmdbId: meta.moviedb_id,
    imdbId: meta.imdb_id || (meta.id?.startsWith("tt") ? meta.id : undefined),
    trailerQuery: `${meta.name} ${year || ""} official trailer`.trim(),
    country: (meta as any).country || "",
    qualities: [],
    videos: meta.videos || [],
    isAvailable: true,
    primaryMedia: {
      tmdb_id: meta.moviedb_id,
      date: year ? `${year}-01-01` : undefined,
    },
  };
}

function qualityRank(badge: string): number {
  const u = badge.toUpperCase();
  if (u.includes("4K") || u.includes("2160")) return 4;
  if (u.includes("1080")) return 3;
  if (u.includes("720")) return 2;
  return 1;
}

function parseSizeFromText(text: string): number {
  const m = text.match(/(\d+(?:\.\d+)?)\s*(GB|MB)/i);
  if (!m) return 0;
  const val = parseFloat(m[1]);
  if (!Number.isFinite(val)) return 0;
  return m[2].toUpperCase() === "GB"
    ? Math.round(val * 1024 * 1024 * 1024)
    : Math.round(val * 1024 * 1024);
}

export function stremioStreamsToQualities(streams: StremioStream[]): StreamingQualityOption[] {
  const parsed = (streams || [])
    .filter((s) => Boolean(s.url) && /^https?:\/\//i.test(s.url || ""))
    .filter((s) => {
      const reqH = s.behaviorHints?.proxyHeaders?.request;
      return !reqH || Object.keys(reqH).length === 0;
    })
    .map((s, idx) => {
      const combined = `${s.name || ""} ${s.title || ""} ${s.behaviorHints?.filename || ""}`;
      const audioBadges = parseAudioBadges(combined);
      const codec = parseCodec(combined);
      const lines = (s.title || "")
        .split("\n")
        .map((l) =>
          l
            .replace(
              /^(?:📁|🍿|🏷️|🏷|🎞️|🎞|🛰️|🛰|💾|🙊|📝|✨|🎬|❄️|❄|\s)+/,
              ""
            )
            .trim()
        )
        .filter(Boolean);
      const rawLine0 = lines[0] || "";
      const isTitleLine = (s.title || "").trim().startsWith("🍿");
      const fileName =
        s.behaviorHints?.filename ||
        (isTitleLine ? lines[1] || rawLine0 : rawLine0) ||
        s.name ||
        `Stream ${idx + 1}`;
      // Filename is the source of truth for quality/format tags. Only fall
      // back to the stream name/title when the filename itself carries no
      // resolution (or no format tag), so a 1080p file can never be
      // labelled 4K UHD because another quality was mentioned elsewhere.
      const qualityBadge =
        parseResolutionBadge(fileName) || parseQualityBadge(combined);
      const fileFormatTags = parseFormatTags(fileName);
      const formatTags =
        fileFormatTags.length > 0 ? fileFormatTags : parseFormatTags(combined);
      const sizeBytes =
        s.size_bytes ||
        s.behaviorHints?.videoSize ||
        parseSizeFromText(s.title || "") ||
        0;

      return {
        id: `stream_${idx}`,
        label: s.name || qualityBadge,
        qualityBadge,
        formatTags,
        file_name: fileName,
        caption: s.title || "",
        file_size: sizeBytes,
        streamUrl: s.url as string,
        isMain: false,
        audioBadges,
        media_info: {
          resolution: qualityBadge,
          video_codec: codec,
          languages: audioBadges,
          languages_str: audioBadges.join(", "),
        },
      };
    });

  // Sort strictly: highest quality first (4K > 1080p > 720p > HD), then largest size descending
  parsed.sort((a, b) => {
    const rankDiff = qualityRank(b.qualityBadge) - qualityRank(a.qualityBadge);
    if (rankDiff !== 0) return rankDiff;
    return (b.file_size || 0) - (a.file_size || 0);
  });

  if (parsed.length > 0) {
    parsed[0].isMain = true;
  }

  return parsed;
}

const _siteTitleCache = new Map<string, MovieMetadata>();
let _warmIndexPromise: Promise<void> | null = null;

export function indexCatalogTitles(items: MovieMetadata[]) {
  if (!Array.isArray(items)) return;
  for (const m of items) {
    if (!m || !m.id || !m.cleanTitle) continue;
    const key = `${m.type || "movie"}_${m.id}`;
    const existing = _siteTitleCache.get(key);
    if (!existing || (!existing.posterUrl && m.posterUrl)) {
      _siteTitleCache.set(key, m);
    }
  }
}

function scoreTitleMatch(movie: MovieMetadata, qLower: string, qTokens: string[]): number {
  const titleLower = (movie.cleanTitle || "").toLowerCase().trim();
  const titleWithYear = movie.year ? `${titleLower} ${movie.year}` : titleLower;
  const yearStr = String(movie.year || "").trim();
  const yearToken = qTokens.find((t) => /^(19|20)\d{2}$/.test(t));
  const nonYearTokens = yearToken ? qTokens.filter((t) => t !== yearToken) : qTokens;
  const qNoYear = nonYearTokens.join(" ");

  let score = 0;

  if (titleLower === qLower || titleWithYear === qLower) {
    score = 1000;
  } else if (
    yearToken &&
    yearStr === yearToken &&
    qNoYear &&
    (titleLower === qNoYear || titleLower.startsWith(qNoYear))
  ) {
    score = 940;
  } else if (titleLower.startsWith(qLower) || titleWithYear.startsWith(qLower)) {
    score = 860;
  } else {
    const words = titleLower.split(/[\s\-:.,!?()]+/).filter(Boolean);
    if (words.some((w) => w.startsWith(qLower))) {
      score = 720;
    } else if (titleWithYear.includes(qLower)) {
      score = 560;
    } else if (qTokens.length > 1 && qTokens.every((t) => titleWithYear.includes(t))) {
      score = 480;
    } else if (
      yearToken &&
      qNoYear &&
      nonYearTokens.every((t) => titleLower.includes(t))
    ) {
      score = yearStr === yearToken ? 420 : 240;
    } else {
      const castMatch = (movie.cast || []).some((c) => c.toLowerCase().includes(qLower));
      const genreMatch = (movie.genres || []).some((g) => g.toLowerCase().includes(qLower));
      const dirMatch = (movie.director || "").toLowerCase().includes(qLower);
      if (castMatch || dirMatch) score = 300;
      else if (genreMatch) score = 200;
    }
  }

  if (score === 0) return 0;
  const ratingBoost = Math.min(45, (movie.rating || 0) * 4);
  const yearNum = parseInt(yearStr || "0", 10) || 0;
  const yearBoost = yearNum > 1950 ? (yearNum - 1950) * 0.15 : 0;
  const posterBoost = movie.posterUrl ? 8 : 0;
  return score + ratingBoost + yearBoost + posterBoost;
}

export function getInstantSuggestions(
  query: string,
  extraPool: MovieMetadata[] = [],
  typeFilter: "all" | "movie" | "series" = "all",
  limit = 12
): MovieMetadata[] {
  const qLower = query.trim().toLowerCase();
  if (!qLower) return [];
  indexCatalogTitles(extraPool);

  const qTokens = qLower.split(/\s+/).filter(Boolean);
  const scored: { movie: MovieMetadata; score: number }[] = [];

  _siteTitleCache.forEach((m) => {
    if (typeFilter !== "all" && m.type !== typeFilter) return;
    const sc = scoreTitleMatch(m, qLower, qTokens);
    if (sc > 0) scored.push({ movie: m, score: sc });
  });

  scored.sort((a, b) => b.score - a.score);
  return scored.slice(0, limit).map((s) => s.movie);
}

export async function warmSiteSearchIndex(): Promise<void> {
  if (_siteTitleCache.size >= 85) return;
  if (_warmIndexPromise) return _warmIndexPromise;

  // Free-tier saving: this used to fire 6 catalog calls when Search
  // opened. Homepage rows already index their titles into the same
  // cache, and remote search still checks 4 catalogs when typing,
  // so 2 warm-up calls (latest movies + latest series) are enough
  // for instant suggestions. Saves 4 function calls per session.
  _warmIndexPromise = Promise.allSettled([
    fetchStremioCatalogRaw({ type: "movie", id: "latest_movies", skip: 0 }),
    fetchStremioCatalogRaw({ type: "series", id: "latest_series", skip: 0 }),
  ])
    .then(() => {})
    .finally(() => {
      _warmIndexPromise = null;
    });

  return _warmIndexPromise;
}

function isAnimeItem(m: MovieMetadata): boolean {
  const c = (m.country || "").toLowerCase();
  if (c.includes("japan")) return true;
  if (c && !c.includes("japan")) return false;
  return /(naruto|one piece|attack on titan|jujutsu|demon slayer|dragon ball|bleach|black clover|spirited away|your name|suzume|death note|solo leveling|chainsaw man|spy x family|my hero academia|hunter x hunter|evangelion|akira|mononoke|totoro|howl|haikyu)/i.test(
    m.cleanTitle || ""
  );
}

export async function fetchStremioCatalogRaw(params: {
  type: "movie" | "series";
  id: string;
  genre?: string;
  search?: string;
  skip?: number;
  source?: "cinemeta";
  signal?: AbortSignal;
}): Promise<MovieMetadata[]> {
  const qs = new URLSearchParams({
    type: params.type,
    id: params.id,
  });
  if (params.genre && params.genre !== "all") qs.set("genre", params.genre);
  if (params.search) qs.set("search", params.search);
  if (params.skip && params.skip > 0) qs.set("skip", String(params.skip));
  if (params.source) qs.set("source", params.source);

  try {
    const res = await fetch(`/api/stremio/catalog?${qs.toString()}`, {
      signal: params.signal,
    });
    if (!res.ok) return [];
    const data = await res.json();
    const metas: StremioMeta[] = Array.isArray(data.metas) ? data.metas : [];
    const mapped = metas.map((m) => stremioMetaToMovie(m, params.type));
    indexCatalogTitles(mapped);
    return mapped;
  } catch (err: any) {
    if (err?.name !== "AbortError") {
      console.warn("fetchStremioCatalogRaw error:", err);
    }
    return [];
  }
}

// ---- Honest homepage rows (Top 10 / Trending / New Movies) ----
// No shuffle for these rows. Same catalog pools always give the same order,
// so Watch Together partners see identical rows. Ties break by id, then title.

function movieYearNum(m: MovieMetadata): number {
  const y = parseInt(String(m.year || "").slice(0, 4), 10);
  return Number.isFinite(y) ? y : 0;
}

function movieRatingNum(m: MovieMetadata): number {
  const r = typeof m.rating === "number" ? m.rating : parseFloat(String(m.rating || "0"));
  // >9.5 is treated as missing for honest sorting too.
  return Number.isFinite(r) && r > 0 && r <= 9.5 ? r : 0;
}

function honestTieBreak(a: MovieMetadata, b: MovieMetadata): number {
  const byId = String(a.id || "").localeCompare(String(b.id || ""));
  if (byId !== 0) return byId;
  return String(a.cleanTitle || "").localeCompare(String(b.cleanTitle || ""));
}

/**
 * One identity per title across sources: IMDb id when present (TeleStremio
 * and Cinemeta can spell the same title with different raw ids), else TMDB
 * id, else normalized title + year + type.
 */
function movieKey(m: MovieMetadata): string {
  const imdb =
    (m as any).imdbId ||
    String(m.id || "").match(/tt\d{5,}/)?.[0] ||
    "";
  if (imdb) return `imdb:${String(imdb).toLowerCase()}`;
  const tmdb = (m as any).tmdbId;
  if (tmdb) return `tmdb:${tmdb}`;
  const title = String(m.cleanTitle || "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
  return `title:${title}|${movieYearNum(m)}|${m.type || "movie"}`;
}

function dedupeMovies(list: MovieMetadata[]): MovieMetadata[] {
  const seen = new Set<string>();
  const out: MovieMetadata[] = [];
  for (const m of list) {
    if (!m || !m.id) continue;
    const key = movieKey(m);
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(m);
  }
  return out;
}

/**
 * Take up to `target` items in sorted order, skipping titles already used
 * in an earlier row. Never fill a short row with repeats: PR #15 filled
 * rows back up to a minimum from already-used titles, which is exactly
 * why Trending titles repeated in New Movies live when the fresh pool
 * ran small after hero + Top 10 + Trending took their share.
 */
function takeHonestRow(
  sorted: MovieMetadata[],
  exclude: Set<string>,
  target: number
): MovieMetadata[] {
  return dedupeMovies(sorted)
    .filter((m) => !exclude.has(movieKey(m)))
    .slice(0, target);
}

/** Top 10: highest real rating first; tie = newer year, then id. */
function sortTop10(pool: MovieMetadata[]): MovieMetadata[] {
  const unique = dedupeMovies(pool);
  const rated = unique.filter((m) => movieRatingNum(m) > 0);
  const base = rated.length >= 10 ? rated : unique;
  return [...base].sort((a, b) => {
    const byRating = movieRatingNum(b) - movieRatingNum(a);
    if (byRating !== 0) return byRating;
    const byYear = movieYearNum(b) - movieYearNum(a);
    if (byYear !== 0) return byYear;
    return honestTieBreak(a, b);
  });
}

/**
 * Trending score = rating x 10 + freshness bonus.
 * Freshness: this year +20, minus 4 for each older year, minimum 0.
 * Future-dated titles get no freshness bonus.
 */
function trendingScore(m: MovieMetadata, currentYear: number): number {
  const year = movieYearNum(m);
  let freshness = 0;
  if (year > 0 && year <= currentYear) {
    freshness = Math.max(0, 20 - (currentYear - year) * 4);
  }
  return movieRatingNum(m) * 10 + freshness;
}

function sortTrending(pool: MovieMetadata[], currentYear: number): MovieMetadata[] {
  return dedupeMovies(pool).sort((a, b) => {
    const byScore = trendingScore(b, currentYear) - trendingScore(a, currentYear);
    if (byScore !== 0) return byScore;
    const byRating = movieRatingNum(b) - movieRatingNum(a);
    if (byRating !== 0) return byRating;
    return honestTieBreak(a, b);
  });
}

/** New Movies: newest year first, then rating. Future-dated titles excluded. */
function sortNewMovies(pool: MovieMetadata[], currentYear: number): MovieMetadata[] {
  const dated = dedupeMovies(pool).filter((m) => {
    const y = movieYearNum(m);
    return y > 0 && y <= currentYear;
  });
  const base = dated.length >= 8 ? dated : dedupeMovies(pool).filter((m) => movieYearNum(m) <= currentYear);
  return [...base].sort((a, b) => {
    const byYear = movieYearNum(b) - movieYearNum(a);
    if (byYear !== 0) return byYear;
    const byRating = movieRatingNum(b) - movieRatingNum(a);
    if (byRating !== 0) return byRating;
    return honestTieBreak(a, b);
  });
}

/**
 * Fetches cinema rows for Home.
 * Top 10 / Trending / New Movies are honest sorted rows (see helpers above),
 * never shuffled. Other rows keep seeded variety. When `seedStr` (e.g. Watch
 * Together roomId) is passed, both partners get the exact same Home order.
 */
export async function fetchCinemaSections(seedStr?: string): Promise<CinemaSectionsData | null> {
  try {
    const rng = createRng(seedStr);
    const pickedGenre = shuffleArray(RANDOM_GENRES, rng)[0];
    const skipTopSeries = randomSkip(8, rng);
    const skipGenre = randomSkip(8, rng);

    // Parallel fast initial render across Trending, New, Top 10, Series, Animation, Anime & TV Cartoons.
    // Fetch a second page for latest_movies and top_movies so cross-row dedupe never starves New Movies.
    const [
      freshMovies,
      freshMoviesPage2,
      spotlightMovies,
      spotlightMoviesPage2,
      topSeries,
      genreItems,
      animMovies,
      animSeries,
    ] = await Promise.all([
      fetchStremioCatalogRaw({ type: "movie", id: "latest_movies", skip: 0 }),
      fetchStremioCatalogRaw({ type: "movie", id: "latest_movies", skip: 20 }),
      fetchStremioCatalogRaw({ type: "movie", id: "top_movies", skip: 0 }),
      fetchStremioCatalogRaw({ type: "movie", id: "top_movies", skip: 20 }),
      fetchStremioCatalogRaw({ type: "series", id: "top_series", skip: skipTopSeries }),
      fetchStremioCatalogRaw({
        type: "movie",
        id: "top_movies",
        genre: pickedGenre,
        skip: skipGenre,
      }),
      fetchStremioCatalogRaw({
        type: "movie",
        id: "top",
        genre: "Animation",
        source: "cinemeta",
        skip: 0,
      }),
      fetchStremioCatalogRaw({
        type: "series",
        id: "top",
        genre: "Animation",
        source: "cinemeta",
        skip: 0,
      }),
    ]);

    const combinedFresh = dedupeMovies([...freshMovies, ...freshMoviesPage2]);
    const combinedSpotlight = dedupeMovies([...spotlightMovies, ...spotlightMoviesPage2]);
    const combinedMovies = dedupeMovies([...combinedFresh, ...combinedSpotlight]);

    const animeList = shuffleArray(
      [...animSeries, ...animMovies].filter((m) => isAnimeItem(m)),
      rng
    );

    const cartoonList = shuffleArray(
      animSeries.filter((m) => !isAnimeItem(m)),
      rng
    );

    const heroPool = shuffleArray(
      [...spotlightMovies, ...freshMovies, ...genreItems, ...animMovies.slice(0, 5)].filter(
        (m) => Boolean(m.backdropUrl || m.posterUrl)
      ),
      rng
    );
    const seenHero = new Set<string>();
    const hero: MovieMetadata[] = [];
    for (const m of heroPool) {
      const key = movieKey(m);
      if (!seenHero.has(key)) {
        seenHero.add(key);
        hero.push(m);
        if (hero.length >= 6) break;
      }
    }

    // Honest rows: sorted, deduped, and not repeating hero titles where
    // the pool allows. Allocation order: hero, Top 10, Trending, New Movies.
    const currentYear = new Date().getFullYear();
    // One shared used-set for every row, in display order: hero, Top 10,
    // Trending, New Movies, Series, Anime, Animation & Cartoons, genre.
    const usedIds = new Set<string>(hero.map((m) => movieKey(m)));
    const markUsed = (list: MovieMetadata[]) =>
      list.forEach((m) => usedIds.add(movieKey(m)));

    const top10 = takeHonestRow(
      sortTop10(combinedMovies),
      usedIds,
      10
    );
    markUsed(top10);

    const trending = takeHonestRow(
      sortTrending(combinedMovies, currentYear),
      usedIds,
      15
    );
    markUsed(trending);

    // Pull from full fresh + spotlight pools (plus genre fallback if needed) so New Movies stays full without repeats
    const newMovies = takeHonestRow(
      sortNewMovies([...combinedMovies, ...genreItems], currentYear),
      usedIds,
      15
    );
    markUsed(newMovies);

    // Dedupe across ALL rows: every row marks its titles used, so the
    // same title does not repeat row after row. Series moved higher.
    // Animation Movies + TV Cartoons merged into one row (they overlapped).
    const takeAndMark = (pool: MovieMetadata[], target: number) => {
      const picked = takeHonestRow(pool, usedIds, target);
      markUsed(picked);
      return picked;
    };

    const rows: DynamicRow[] = [
      {
        id: "top_picks",
        title: "Top 10",
        movies: top10,
        isNumbered: true,
      },
      {
        id: "spotlight",
        title: "Trending",
        movies: trending,
      },
      {
        id: "latest_movies",
        title: "New Movies",
        movies: newMovies,
      },
      {
        id: "latest_series",
        title: "Series",
        movies: takeAndMark(shuffleArray(topSeries, rng), 15),
      },
      {
        id: "anime_row",
        title: "Anime",
        movies: takeAndMark(animeList, 18),
      },
      {
        id: "animation_row",
        title: "Animation & Cartoons",
        movies: takeAndMark(
          shuffleArray([...animMovies, ...cartoonList], rng),
          18
        ),
      },
      {
        id: `genre_${pickedGenre}`,
        title: pickedGenre,
        movies: takeAndMark(shuffleArray(genreItems, rng), 15),
      },
    ].filter((r) => r.movies.length > 0);

    return { hero, rows };
  } catch (err) {
    console.warn("fetchCinemaSections failed:", err);
    return null;
  }
}

/**
 * Fetches a page for the Browse section (2 lightweight requests max).
 */
export async function fetchUnlimitedFeedBatch(params: {
  page: number;
  seedOffset: number;
  mode: "all" | "movie" | "series";
  seedStr?: string;
}): Promise<MovieMetadata[]> {
  const rng = createRng(
    params.seedStr ? `${params.seedStr}_b_${params.page}_${params.mode}` : undefined
  );
  const skip = (params.seedOffset + params.page) * 15;

  if (params.mode === "movie") {
    const items = await fetchStremioCatalogRaw({ type: "movie", id: "top_movies", skip });
    return shuffleArray(items, rng);
  }

  if (params.mode === "series") {
    const items = await fetchStremioCatalogRaw({ type: "series", id: "top_series", skip });
    return shuffleArray(items, rng);
  }

  const [movies, series] = await Promise.all([
    fetchStremioCatalogRaw({ type: "movie", id: "top_movies", skip }),
    fetchStremioCatalogRaw({ type: "series", id: "top_series", skip }),
  ]);

  return shuffleArray([...movies, ...series], rng);
}

export async function fetchCatalogMovies(params: {
  query?: string;
  genre?: string;
  type?: "movie" | "series" | "all";
  page?: number;
  signal?: AbortSignal;
}): Promise<{ items: MovieMetadata[]; hasMore: boolean }> {
  const qRaw = params.query?.trim() || "";
  const page = params.page || 1;
  const skip = (page - 1) * 15;
  const typeFilter = params.type || "movie";

  // Strong multi-catalog + local-index search when user enters any search text (even 1 letter!)
  if (qRaw) {
    const qLower = qRaw.toLowerCase();
    const qTokens = qLower.split(/\s+/).filter(Boolean);
    // If user typed title + year like "leo 2023", also search the clean title without trailing year on remote addon
    const qRemote = qRaw.replace(/\s+(19|20)\d{2}$/, "").trim() || qRaw;

    const tasks: Promise<MovieMetadata[]>[] = [];
    if (typeFilter === "all" || typeFilter === "movie") {
      tasks.push(
        fetchStremioCatalogRaw({
          type: "movie",
          id: "top_movies",
          search: qRemote,
          skip,
          signal: params.signal,
        })
      );
      if (page === 1) {
        tasks.push(
          fetchStremioCatalogRaw({
            type: "movie",
            id: "latest_movies",
            search: qRemote,
            skip: 0,
            signal: params.signal,
          })
        );
      }
    }
    if (typeFilter === "all" || typeFilter === "series") {
      tasks.push(
        fetchStremioCatalogRaw({
          type: "series",
          id: "top_series",
          search: qRemote,
          skip,
          signal: params.signal,
        })
      );
      if (page === 1) {
        tasks.push(
          fetchStremioCatalogRaw({
            type: "series",
            id: "latest_series",
            search: qRemote,
            skip: 0,
            signal: params.signal,
          })
        );
      }
    }

    const settled = await Promise.allSettled(tasks);
    const mergedMap = new Map<string, MovieMetadata>();
    settled.forEach((res) => {
      if (res.status === "fulfilled") {
        res.value.forEach((m) => {
          mergedMap.set(`${m.type}_${m.id}`, m);
        });
      }
    });

    // Also include all local indexed matches from our site on page 1 (vital for 1-char queries like "l")
    if (page === 1) {
      getInstantSuggestions(qRaw, [], typeFilter, 40).forEach((m) => {
        if (!mergedMap.has(`${m.type}_${m.id}`)) {
          mergedMap.set(`${m.type}_${m.id}`, m);
        }
      });
    }

    const list = Array.from(mergedMap.values());
    list.sort((a, b) => {
      const sa = scoreTitleMatch(a, qLower, qTokens);
      const sb = scoreTitleMatch(b, qLower, qTokens);
      if (sb !== sa) return sb - sa;
      return (b.rating || 0) - (a.rating || 0);
    });

    const remoteHadMore =
      list.length >= 15 &&
      settled.some((r) => r.status === "fulfilled" && r.value.length >= 15);

    return {
      items: list,
      hasMore: remoteHadMore,
    };
  }

  const gLower = (params.genre || "").toLowerCase();
  if (gLower === "anime" || gLower === "cartoons" || gLower === "tv cartoons") {
    const [animSeries, animMovies] = await Promise.all([
      fetchStremioCatalogRaw({
        type: "series",
        id: "top",
        genre: "Animation",
        source: "cinemeta",
        skip,
        signal: params.signal,
      }),
      gLower === "anime"
        ? fetchStremioCatalogRaw({
            type: "movie",
            id: "top",
            genre: "Animation",
            source: "cinemeta",
            skip,
            signal: params.signal,
          })
        : Promise.resolve([]),
    ]);

    const pool = [...animSeries, ...animMovies].filter((m) =>
      gLower === "anime" ? isAnimeItem(m) : !isAnimeItem(m)
    );
    const filteredByType =
      typeFilter === "all" ? pool : pool.filter((m) => m.type === typeFilter);
    return {
      items: filteredByType,
      hasMore: animSeries.length >= 12 || animMovies.length >= 12,
    };
  }

  const singleType = typeFilter === "all" ? "movie" : typeFilter;
  const id = params.genre
    ? singleType === "series"
      ? "top_series"
      : "top_movies"
    : singleType === "series"
    ? "latest_series"
    : "latest_movies";

  const items = await fetchStremioCatalogRaw({
    type: singleType,
    id,
    genre: params.genre && params.genre !== "all" ? params.genre : undefined,
    skip,
    signal: params.signal,
  });

  return {
    items,
    hasMore: items.length >= 12,
  };
}

export async function fetchMovieMetaAndStreams(
  id: string,
  type: "movie" | "series" = "movie",
  streamIdOverride?: string
): Promise<{
  movie: MovieMetadata | null;
  qualities: StreamingQualityOption[];
  subtitles: StremioSubtitle[];
}> {
  const targetStreamId = streamIdOverride || id;

  try {
    const [metaRes, streamRes] = await Promise.all([
      fetch(`/api/stremio/meta?type=${encodeURIComponent(type)}&id=${encodeURIComponent(id)}`),
      fetch(
        `/api/stremio/streams?type=${encodeURIComponent(type)}&id=${encodeURIComponent(
          targetStreamId
        )}`
      ),
    ]);

    const metaJson = metaRes.ok ? await metaRes.json() : { meta: null };
    const streamJson = streamRes.ok ? await streamRes.json() : { streams: [], subtitles: [] };

    const qualities = stremioStreamsToQualities(streamJson.streams || []);
    const subtitles: StremioSubtitle[] = streamJson.subtitles || [];

    const movie = metaJson.meta ? stremioMetaToMovie(metaJson.meta, type) : null;
    if (movie) {
      movie.qualities = qualities;
      movie.subtitles = subtitles;
      if (qualities.length > 0) {
        movie.resolutionBadge = qualities[0].qualityBadge;
        movie.audioBadges = qualities[0].audioBadges || [];
      }
    }

    return { movie, qualities, subtitles };
  } catch (err) {
    console.warn("fetchMovieMetaAndStreams error:", err);
    return { movie: null, qualities: [], subtitles: [] };
  }
}
