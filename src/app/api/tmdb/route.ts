import { NextRequest, NextResponse } from "next/server";
import {
  fetchTmdbDetailMedia,
  fetchTmdbLogoUrl,
  isTmdbConfigured,
  resolveTmdbId,
  TmdbMediaKind,
} from "../../../lib/tmdbServer";

// Narrow, whitelisted TMDB access for the UI. The API key stays server-side
// in TMDB_API_KEY. This is not an open proxy: only two fixed actions exist.
const CACHE_HEADERS = {
  "Cache-Control": "public, s-maxage=86400, stale-while-revalidate=604800",
};

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const action = searchParams.get("action");
  if (action !== "logo" && action !== "detail-media") {
    return NextResponse.json({ error: "Unknown action" }, { status: 400 });
  }

  const mediaKind: TmdbMediaKind = searchParams.get("type") === "series" ? "tv" : "movie";
  const tmdbIdRaw = searchParams.get("tmdbId");
  const imdbId = searchParams.get("imdbId");

  let tmdbId: number | null = null;
  if (tmdbIdRaw !== null) {
    if (!/^\d{1,10}$/.test(tmdbIdRaw)) {
      return NextResponse.json({ error: "Invalid tmdbId" }, { status: 400 });
    }
    tmdbId = Number(tmdbIdRaw);
  }
  if (imdbId !== null && !/^tt\d{5,10}$/i.test(imdbId)) {
    return NextResponse.json({ error: "Invalid imdbId" }, { status: 400 });
  }
  if (!tmdbId && !imdbId) {
    return NextResponse.json({ error: "Missing id" }, { status: 400 });
  }

  // Graceful degradation: UI keeps posters/backdrops it already has.
  if (!isTmdbConfigured()) {
    return NextResponse.json(
      { configured: false, logoUrl: null, backdrops: [], cast: [], trailer: null },
      { headers: { "Cache-Control": "public, s-maxage=60" } }
    );
  }

  const resolvedId = await resolveTmdbId(tmdbId, imdbId, mediaKind);
  if (!resolvedId) {
    return NextResponse.json(
      { configured: true, logoUrl: null, backdrops: [], cast: [], trailer: null },
      { headers: CACHE_HEADERS }
    );
  }

  if (action === "logo") {
    const logoUrl = await fetchTmdbLogoUrl(mediaKind, resolvedId);
    return NextResponse.json({ configured: true, logoUrl }, { headers: CACHE_HEADERS });
  }

  const media = await fetchTmdbDetailMedia(mediaKind, resolvedId);
  return NextResponse.json({ configured: true, ...media }, { headers: CACHE_HEADERS });
}
