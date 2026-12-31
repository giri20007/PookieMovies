// Client helper: calls our own /api/tmdb route. No API key in the browser.
export interface TmdbLookup {
  tmdbId?: number | null;
  imdbId?: string | null;
  type?: string | null;
}

export interface TmdbDetailMedia {
  backdrops: string[];
  cast: { id: string | number; name: string; character?: string; profileUrl: string | null }[];
  trailer: { key: string; title: string } | null;
}

function buildQuery(action: string, lookup: TmdbLookup): string | null {
  const params = new URLSearchParams({ action });
  params.set("type", lookup.type === "series" ? "series" : "movie");
  if (lookup.tmdbId && Number.isInteger(lookup.tmdbId) && lookup.tmdbId > 0) {
    params.set("tmdbId", String(lookup.tmdbId));
  } else if (lookup.imdbId && /^tt\d+$/i.test(lookup.imdbId)) {
    params.set("imdbId", lookup.imdbId);
  } else {
    return null;
  }
  return params.toString();
}

export async function fetchTmdbLogoUrl(lookup: TmdbLookup): Promise<string | null> {
  const query = buildQuery("logo", lookup);
  if (!query) return null;
  try {
    const res = await fetch(`/api/tmdb?${query}`);
    if (!res.ok) return null;
    const data = await res.json();
    return typeof data?.logoUrl === "string" ? data.logoUrl : null;
  } catch {
    return null;
  }
}

export async function fetchTmdbDetailMedia(
  lookup: TmdbLookup
): Promise<TmdbDetailMedia | null> {
  const query = buildQuery("detail-media", lookup);
  if (!query) return null;
  try {
    const res = await fetch(`/api/tmdb?${query}`);
    if (!res.ok) return null;
    const data = await res.json();
    return {
      backdrops: Array.isArray(data?.backdrops) ? data.backdrops : [],
      cast: Array.isArray(data?.cast) ? data.cast : [],
      trailer: data?.trailer?.key ? data.trailer : null,
    };
  } catch {
    return null;
  }
}
