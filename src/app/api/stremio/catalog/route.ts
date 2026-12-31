import { NextRequest, NextResponse } from "next/server";

const CINEMETA_BASE = "https://v3-cinemeta.strem.io";

function getAddonBaseUrl(): string {
  const raw = process.env.TELESTREMIO_ADDON_URL || "";
  if (!raw) return "";
  return raw.replace(/\/manifest\.json\/?$/i, "").replace(/\/+$/, "");
}

async function fetchCatalogPrimary(url: string, revalidate = 600): Promise<any[]> {
  try {
    const res = await fetch(url, { next: { revalidate } });
    if (!res.ok) return [];
    const data = await res.json();
    return Array.isArray(data?.metas) ? data.metas : [];
  } catch (err) {
    console.warn("Primary catalog fetch error:", err);
    return [];
  }
}

async function fetchCatalogCinemeta(
  url: string,
  timeoutMs: number,
  revalidate = 600
): Promise<any[]> {
  try {
    const res = await Promise.race([
      fetch(url, { next: { revalidate } }),
      new Promise<null>((resolve) => setTimeout(() => resolve(null), timeoutMs)),
    ]);
    if (!res || !res.ok) return [];
    const data = await res.json();
    return Array.isArray(data?.metas) ? data.metas : [];
  } catch {
    return [];
  }
}

export async function GET(req: NextRequest) {
  const baseUrl = getAddonBaseUrl();
  const { searchParams } = new URL(req.url);
  const type = searchParams.get("type") || "movie";
  const id = searchParams.get("id") || "latest_movies";
  const genre = searchParams.get("genre");
  const search = searchParams.get("search");
  const skip = searchParams.get("skip");
  const source = searchParams.get("source");

  // Free-tier saving: normal catalog rows (home, browse, genre) can
  // be cached at the edge for 10 minutes instead of 2, so repeat
  // visits do not re-run this function. Search stays short (2 min)
  // so results feel fresh. New titles may take up to ~10 minutes
  // to appear in rows.
  const isSearch = Boolean(search);
  const cacheHeader = isSearch
    ? "public, s-maxage=120, stale-while-revalidate=300"
    : "public, s-maxage=600, stale-while-revalidate=900";
  const upstreamRevalidate = isSearch ? 60 : 600;

  const extras: string[] = [];
  if (genre) extras.push(`genre=${encodeURIComponent(genre)}`);
  if (search) extras.push(`search=${encodeURIComponent(search)}`);
  if (skip && Number(skip) > 0) extras.push(`skip=${encodeURIComponent(skip)}`);

  const buildPath = (catId: string) =>
    extras.length > 0
      ? `/catalog/${encodeURIComponent(type)}/${encodeURIComponent(catId)}/${extras.join("&")}.json`
      : `/catalog/${encodeURIComponent(type)}/${encodeURIComponent(catId)}.json`;

  if (source === "cinemeta") {
    const cinemetaCat = id === "imdbRating" || id === "year" ? id : "top";
    const metas = await fetchCatalogCinemeta(
      `${CINEMETA_BASE}${buildPath(cinemetaCat)}`,
      5000,
      isSearch ? 180 : 600
    );
    return NextResponse.json(
      { metas },
      { headers: { "Cache-Control": cacheHeader } }
    );
  }

  if (!baseUrl) {
    return NextResponse.json(
      { error: "TELESTREMIO_ADDON_URL is not configured", metas: [] },
      { status: 500 }
    );
  }

  const shouldEnrichCinemeta = Boolean(search) || genre?.toLowerCase() === "animation";
  const [primaryMetas, extraMetas] = await Promise.all([
    fetchCatalogPrimary(`${baseUrl}${buildPath(id)}`, upstreamRevalidate),
    shouldEnrichCinemeta
      ? fetchCatalogCinemeta(`${CINEMETA_BASE}${buildPath("top")}`, 4500, upstreamRevalidate)
      : Promise.resolve([]),
  ]);

  let finalExtraMetas = extraMetas;
  if (primaryMetas.length === 0 && !shouldEnrichCinemeta) {
    const fallbackCat =
      id === "latest_movies" || id === "latest_series" ? "year" : "top";
    finalExtraMetas = await fetchCatalogCinemeta(
      `${CINEMETA_BASE}${buildPath(fallbackCat)}`,
      4500,
      upstreamRevalidate
    );
  }

  const seen = new Set<string>();
  const merged: any[] = [];
  for (const m of [...primaryMetas, ...finalExtraMetas]) {
    if (!m?.id || seen.has(m.id)) continue;
    seen.add(m.id);
    merged.push(m);
  }

  return NextResponse.json(
    { metas: merged },
    {
      headers: {
        "Cache-Control": cacheHeader,
      },
    }
  );
}
