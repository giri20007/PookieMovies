import React, { Suspense } from "react";
import type { Metadata } from "next";
import MovieDetailClient from "../../../components/MovieDetailClient";

const CINEMETA_BASE = "https://v3-cinemeta.strem.io";

async function fetchMetaForOg(id: string, type: string): Promise<any | null> {
  const safeType = type === "series" ? "series" : "movie";
  const addonBase = (process.env.TELESTREMIO_ADDON_URL || "")
    .replace(/\/manifest\.json\/?$/i, "")
    .replace(/\/+$/, "");

  const tryFetch = async (url: string) => {
    try {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 2600);
      const res = await fetch(url, {
        signal: controller.signal,
        next: { revalidate: 600 },
      });
      clearTimeout(timer);
      if (!res.ok) return null;
      const json = await res.json();
      return json?.meta || null;
    } catch {
      return null;
    }
  };

  if (/^tt\d+/i.test(id)) {
    const cm = await tryFetch(
      `${CINEMETA_BASE}/meta/${encodeURIComponent(safeType)}/${encodeURIComponent(
        id
      )}.json`
    );
    if (cm) return cm;
  }

  if (addonBase) {
    return tryFetch(
      `${addonBase}/meta/${encodeURIComponent(safeType)}/${encodeURIComponent(
        id
      )}.json`
    );
  }

  return null;
}

export async function generateMetadata({
  params,
  searchParams,
}: {
  params: { id: string };
  searchParams: { type?: string };
}): Promise<Metadata> {
  const id = decodeURIComponent(params?.id || "");
  const type = searchParams?.type === "series" ? "series" : "movie";
  const meta = id ? await fetchMetaForOg(id, type) : null;

  if (!meta) {
    return {
      title: "Watch on PookieM",
      description:
        "Stream together with live chat & synced playback on PookieM.",
    };
  }

  const rawTitle = String(meta.name || "Watch on PookieM").trim();
  const year = String(meta.year || meta.releaseInfo || "").slice(0, 4);
  const rating = meta.imdbRating ? ` · ★ ${meta.imdbRating}` : "";
  const fullTitle = `${rawTitle}${year ? ` (${year})` : ""}${rating} — PookieM`;

  const genres = Array.isArray(meta.genres)
    ? meta.genres.slice(0, 3).join(" • ")
    : "";
  const plot = String(meta.description || "").trim();
  const shortPlot =
    plot.length > 150 ? `${plot.slice(0, 147)}...` : plot;
  const description = [
    genres,
    shortPlot,
    "Watch together live on PookieM.",
  ]
    .filter(Boolean)
    .join(" — ");

  const imageUrl =
    meta.background ||
    meta.poster ||
    (/^tt\d+$/i.test(id)
      ? `https://images.metahub.space/background/medium/${id}/img`
      : undefined);

  return {
    title: fullTitle,
    description,
    openGraph: {
      title: fullTitle,
      description,
      type: type === "series" ? "video.tv_show" : "video.movie",
      ...(imageUrl
        ? {
            images: [
              {
                url: imageUrl,
                width: 1280,
                height: 720,
                alt: rawTitle,
              },
            ],
          }
        : {}),
    },
    twitter: {
      card: "summary_large_image",
      title: fullTitle,
      description,
      ...(imageUrl ? { images: [imageUrl] } : {}),
    },
  };
}

export default function DedicatedMoviePage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center p-6">
          <div className="w-10 h-10 rounded-full border-4 border-[#1b0a12] border-t-[#ff4d7c] animate-spin" />
        </div>
      }
    >
      <MovieDetailClient />
    </Suspense>
  );
}
