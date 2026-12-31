import { NextRequest, NextResponse } from "next/server";

const ALLOWED_POSTER_HOSTS = new Set([
  "images.metahub.space",
  "live.metahub.space",
  "image.tmdb.org",
  "www.themoviedb.org",
  "m.media-amazon.com",
  "ia.media-imdb.com",
  "artworks.thetvdb.com",
  "assets.fanart.tv",
]);

async function fetchImageBytes(targetUrl: string): Promise<{ buf: ArrayBuffer; contentType: string } | null> {
  try {
    const parsed = new URL(targetUrl);
    if (parsed.protocol !== "https:" || !ALLOWED_POSTER_HOSTS.has(parsed.hostname.toLowerCase())) {
      return null;
    }
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 5000);
    const upstream = await fetch(parsed.toString(), {
      signal: controller.signal,
      next: { revalidate: 3600 },
    });
    clearTimeout(timer);
    if (!upstream.ok) return null;
    const contentType = upstream.headers.get("content-type") || "image/jpeg";
    if (!contentType.startsWith("image/")) return null;
    const buf = await upstream.arrayBuffer();
    return { buf, contentType };
  } catch {
    return null;
  }
}

export async function GET(req: NextRequest) {
  const rawUrl = req.nextUrl.searchParams.get("url") || "";
  const fallbackId = req.nextUrl.searchParams.get("fallbackId") || "";

  let img = rawUrl ? await fetchImageBytes(rawUrl) : null;
  if (!img && /^tt\d+$/i.test(fallbackId)) {
    img = await fetchImageBytes(`https://images.metahub.space/poster/medium/${fallbackId}/img`);
  }

  if (!img) {
    return NextResponse.json({ error: "Poster unavailable" }, { status: 404 });
  }

  return new NextResponse(img.buf, {
    status: 200,
    headers: {
      "Content-Type": img.contentType,
      "Cache-Control": "public, max-age=86400, s-maxage=86400",
    },
  });
}
