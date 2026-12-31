import { NextRequest, NextResponse } from "next/server";
import { fetchTmdbDetail, resolveTmdbId } from "../../../../lib/tmdbServer";

const CINEMETA_BASE = "https://v3-cinemeta.strem.io";

function getAddonBaseUrl(): string {
  const raw = process.env.TELESTREMIO_ADDON_URL || "";
  if (!raw) return "";
  return raw.replace(/\/manifest\.json\/?$/i, "").replace(/\/+$/, "");
}

function isMissingTitle(name?: unknown): boolean {
  if (typeof name !== "string") return true;
  const trimmed = name.trim().toLowerCase();
  return (
    !trimmed ||
    trimmed === "untitled" ||
    trimmed === "unknown" ||
    trimmed === "n/a" ||
    trimmed === "null"
  );
}

async function fetchMetaSafe(url: string, timeoutMs = 4500): Promise<any | null> {
  try {
    const res = await fetch(url, {
      next: { revalidate: 300 },
      signal: AbortSignal.timeout(timeoutMs),
    });
    if (!res.ok) return null;
    const data = await res.json();
    return data?.meta || null;
  } catch {
    return null;
  }
}

async function fetchTmdbFallbackMeta(id: string, type: string): Promise<any | null> {
  const mediaKind = type === "series" ? "tv" : "movie";
  try {
    let tmdbId: number | null = null;
    if (/^tmdb:\d+$/i.test(id)) {
      tmdbId = Number(id.replace(/^tmdb:/i, ""));
    } else if (/^tt\d+$/i.test(id)) {
      tmdbId = await resolveTmdbId(null, id, mediaKind);
    }

    if (!tmdbId) return null;
    const d = await fetchTmdbDetail(mediaKind, tmdbId);
    if (!d) return null;
    const resolvedTitle = String(d.title || d.name || "").trim();
    if (isMissingTitle(resolvedTitle)) return null;

    const releaseDate = String(d.release_date || d.first_air_date || "");
    const year = releaseDate ? releaseDate.slice(0, 4) : undefined;
    return {
      id,
      type: mediaKind === "tv" ? "series" : "movie",
      name: resolvedTitle,
      poster: d.poster_path ? `https://image.tmdb.org/t/p/w500${d.poster_path}` : undefined,
      background: d.backdrop_path ? `https://image.tmdb.org/t/p/w1280${d.backdrop_path}` : undefined,
      year,
      releaseInfo: year,
      imdb_id: /^tt\d+$/i.test(id) ? id : d.imdb_id,
      moviedb_id: tmdbId,
      genres: Array.isArray(d.genres) ? d.genres.map((g: any) => g.name).filter(Boolean) : [],
      imdbRating: typeof d.vote_average === "number" && d.vote_average > 0 ? d.vote_average.toFixed(1) : undefined,
      description: d.overview || undefined,
      runtime: d.runtime ? `${d.runtime} min` : undefined,
    };
  } catch {
    return null;
  }
}

function mergeMeta(primary: any | null, fallback: any | null): any | null {
  if (!primary && !fallback) return null;
  if (!primary) return fallback;
  if (!fallback) return primary;

  const primaryTitle = isMissingTitle(primary.name)
    ? !isMissingTitle(primary.title)
      ? primary.title
      : null
    : primary.name;
  const fallbackTitle = isMissingTitle(fallback.name)
    ? !isMissingTitle(fallback.title)
      ? fallback.title
      : null
    : fallback.name;

  return {
    ...fallback,
    ...primary,
    name: primaryTitle || fallbackTitle || primary.name || fallback.name,
    poster: primary.poster || fallback.poster,
    background: primary.background || fallback.background,
    logo: primary.logo || fallback.logo,
    description: primary.description || fallback.description,
    year: primary.year || fallback.year,
    releaseInfo: primary.releaseInfo || fallback.releaseInfo,
    imdbRating: primary.imdbRating || fallback.imdbRating,
    genres:
      Array.isArray(primary.genres) && primary.genres.length > 0
        ? primary.genres
        : fallback.genres || [],
    cast:
      Array.isArray(primary.cast) && primary.cast.length > 0
        ? primary.cast
        : fallback.cast || [],
    videos:
      Array.isArray(primary.videos) && primary.videos.length > 0
        ? primary.videos
        : fallback.videos || [],
    moviedb_id: primary.moviedb_id || fallback.moviedb_id,
    imdb_id: primary.imdb_id || fallback.imdb_id,
  };
}

export async function GET(req: NextRequest) {
  const baseUrl = getAddonBaseUrl();
  const { searchParams } = new URL(req.url);
  const type = searchParams.get("type") === "series" ? "series" : "movie";
  const id = searchParams.get("id");

  if (!id) {
    return NextResponse.json({ error: "Missing id", meta: null }, { status: 400 });
  }

  const encodedType = encodeURIComponent(type);
  const encodedId = encodeURIComponent(id);

  let meta: any | null = baseUrl
    ? await fetchMetaSafe(`${baseUrl}/meta/${encodedType}/${encodedId}.json`, 4800)
    : null;

  // Query Cinemeta if primary meta is missing, lacks a real title, or lacks poster/overview
  const needsFallback =
    !meta ||
    isMissingTitle(meta.name || meta.title) ||
    !meta.poster ||
    !meta.description;

  if (needsFallback && /^tt\d+/i.test(id)) {
    const cmMeta = await fetchMetaSafe(
      `${CINEMETA_BASE}/meta/${encodedType}/${encodedId}.json`,
      4500
    );
    meta = mergeMeta(meta, cmMeta);

    // If still missing, try opposite Stremio type in case caller linked movie vs series
    if (!meta || isMissingTitle(meta.name || meta.title)) {
      const altType = type === "series" ? "movie" : "series";
      const altCmMeta = await fetchMetaSafe(
        `${CINEMETA_BASE}/meta/${altType}/${encodedId}.json`,
        3500
      );
      meta = mergeMeta(meta, altCmMeta);
    }
  }

  // Final TMDB fallback for tmdb:... IDs or when Cinemeta/addon lacked title or artwork
  if (!meta || isMissingTitle(meta.name || meta.title) || !meta.poster) {
    const tmdbMeta = await fetchTmdbFallbackMeta(id, type);
    meta = mergeMeta(meta, tmdbMeta);
  }

  if (meta) {
    return NextResponse.json({ meta });
  }

  return NextResponse.json({ meta: null }, { status: 404 });
}
