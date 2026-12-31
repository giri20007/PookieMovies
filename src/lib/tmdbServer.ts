// Server-only TMDB helper. Never import this from client components:
// the API key must stay in the TMDB_API_KEY environment variable.
const TMDB_BASE = "https://api.themoviedb.org/3";

export type TmdbMediaKind = "movie" | "tv";

export function isTmdbConfigured(): boolean {
  return Boolean(process.env.TMDB_API_KEY?.trim());
}

async function tmdbFetch(path: string, params: Record<string, string> = {}): Promise<any | null> {
  const apiKey = process.env.TMDB_API_KEY?.trim();
  if (!apiKey) return null;
  const query = new URLSearchParams({ ...params, api_key: apiKey });
  try {
    const res = await fetch(`${TMDB_BASE}${path}?${query.toString()}`, {
      next: { revalidate: 86400 },
      signal: AbortSignal.timeout(4000),
    });
    if (!res.ok) return null;
    return await res.json();
  } catch {
    return null;
  }
}

export async function findTmdbId(
  imdbId: string,
  mediaKind: TmdbMediaKind
): Promise<number | null> {
  if (!/^tt\d{5,10}$/i.test(imdbId)) return null;
  const data = await tmdbFetch(`/find/${encodeURIComponent(imdbId)}`, {
    external_source: "imdb_id",
  });
  if (!data) return null;
  const hit =
    mediaKind === "tv"
      ? data.tv_results?.[0] || data.movie_results?.[0]
      : data.movie_results?.[0] || data.tv_results?.[0];
  return typeof hit?.id === "number" ? hit.id : null;
}

export async function resolveTmdbId(
  tmdbId: number | null | undefined,
  imdbId: string | null | undefined,
  mediaKind: TmdbMediaKind
): Promise<number | null> {
  if (tmdbId && Number.isInteger(tmdbId) && tmdbId > 0) return tmdbId;
  if (imdbId) return findTmdbId(imdbId, mediaKind);
  return null;
}

export async function fetchTmdbLogoUrl(
  mediaKind: TmdbMediaKind,
  tmdbId: number
): Promise<string | null> {
  const data = await tmdbFetch(`/${mediaKind}/${tmdbId}/images`, {
    include_image_language: "en,null",
  });
  const logos = Array.isArray(data?.logos) ? data.logos : [];
  const chosen =
    logos.find((l: any) => l.file_path?.endsWith(".png") && l.iso_639_1 === "en") ||
    logos.find((l: any) => l.file_path?.endsWith(".png")) ||
    logos[0];
  return chosen?.file_path ? `https://image.tmdb.org/t/p/w500${chosen.file_path}` : null;
}

export interface TmdbDetailMedia {
  backdrops: string[];
  cast: { id: string | number; name: string; character?: string; profileUrl: string | null }[];
  trailer: { key: string; title: string } | null;
}

export async function fetchTmdbDetailMedia(
  mediaKind: TmdbMediaKind,
  tmdbId: number
): Promise<TmdbDetailMedia> {
  const [images, credits, videos] = await Promise.all([
    tmdbFetch(`/${mediaKind}/${tmdbId}/images`),
    tmdbFetch(`/${mediaKind}/${tmdbId}/credits`),
    tmdbFetch(`/${mediaKind}/${tmdbId}/videos`),
  ]);

  const backdrops: string[] = (Array.isArray(images?.backdrops) ? images.backdrops : [])
    .slice(0, 8)
    .map((b: any) => (b.file_path ? `https://image.tmdb.org/t/p/w1280${b.file_path}` : ""))
    .filter(Boolean);

  const cast = (Array.isArray(credits?.cast) ? credits.cast : [])
    .slice(0, 14)
    .map((c: any) => ({
      id: c.id || c.name,
      name: String(c.name || "").trim(),
      character: String(c.character || "").trim() || undefined,
      profileUrl: c.profile_path ? `https://image.tmdb.org/t/p/w185${c.profile_path}` : null,
    }))
    .filter((c: any) => c.name);

  const ytList = (Array.isArray(videos?.results) ? videos.results : []).filter(
    (v: any) => v.site === "YouTube" && v.key
  );
  ytList.sort((a: any, b: any) => {
    const score = (v: any) => (v.type === "Trailer" ? 10 : v.type === "Teaser" ? 5 : 1) + (v.official ? 4 : 0);
    return score(b) - score(a);
  });
  const trailer = ytList[0]?.key
    ? { key: String(ytList[0].key), title: String(ytList[0].name || "Official Trailer") }
    : null;

  return { backdrops, cast, trailer };
}

export async function fetchTmdbDetail(
  mediaKind: TmdbMediaKind,
  tmdbId: number
): Promise<any | null> {
  return tmdbFetch(`/${mediaKind}/${tmdbId}`);
}
