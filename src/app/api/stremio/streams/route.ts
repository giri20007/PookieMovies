import { NextRequest, NextResponse } from "next/server";

function normalizeAddonUrl(raw: string): string {
  return raw
    .trim()
    .replace(/\/manifest\.json\/?$/i, "")
    .replace(/\/+$/, "");
}

function getAddonBaseUrl(): string {
  return normalizeAddonUrl(process.env.TELESTREMIO_ADDON_URL || "");
}

function getSecondaryAddonBaseUrl(): string {
  // Env only: no hardcoded fallback URL/token. If unset, the secondary
  // addon is skipped and the primary addon still works.
  const raw = process.env.CNCVERSE_ADDON_URL;
  if (!raw || raw.toLowerCase() === "off" || raw.toLowerCase() === "false") {
    return "";
  }
  return normalizeAddonUrl(raw);
}

function isSupportedExternalId(id: string): boolean {
  return /^(tt\d+|tmdb:|tvdb:|mal:|kitsu:|anidb:|anilist:)/i.test(id);
}

function isBrowserPlayableStream(s: any): boolean {
  if (!s || typeof s.url !== "string" || !/^https?:\/\//i.test(s.url)) {
    return false;
  }
  const reqHeaders = s.behaviorHints?.proxyHeaders?.request;
  if (reqHeaders && Object.keys(reqHeaders).length > 0) {
    return false;
  }
  return true;
}

async function fetchJsonSafe(url: string, timeoutMs: number): Promise<any | null> {
  try {
    const res = await fetch(url, {
      cache: "no-store",
      signal: AbortSignal.timeout(timeoutMs),
    });
    if (!res.ok) return null;
    return await res.json();
  } catch {
    return null;
  }
}

export async function GET(req: NextRequest) {
  const primaryBase = getAddonBaseUrl();
  const secondaryBase = getSecondaryAddonBaseUrl();
  if (!primaryBase && !secondaryBase) {
    return NextResponse.json(
      { error: "No stream addon configured", streams: [], subtitles: [] },
      { status: 500 }
    );
  }

  const { searchParams } = new URL(req.url);
  const type = searchParams.get("type") || "movie";
  const id = searchParams.get("id");

  if (!id) {
    return NextResponse.json(
      { error: "Missing id", streams: [], subtitles: [] },
      { status: 400 }
    );
  }

  try {
    const encodedType = encodeURIComponent(type);
    const encodedId = encodeURIComponent(id);
    const querySecondary = Boolean(secondaryBase && isSupportedExternalId(id));

    // Giri's plan: TeleStremio is primary, CNCverse is secondary.
    // Files come from ONE addon only. CNCverse is called only when the
    // primary addon is unavailable or returns no usable (playable URL)
    // files. When primary has usable files, CNCverse is not called at
    // all, which also saves time and addon quota.
    const fetchAddon = async (base: string, streamTimeoutMs: number) => {
      const [streamsData, subsData] = await Promise.all([
        fetchJsonSafe(`${base}/stream/${encodedType}/${encodedId}.json`, streamTimeoutMs),
        fetchJsonSafe(`${base}/subtitles/${encodedType}/${encodedId}.json`, 4500),
      ]);
      return { streamsData, subsData };
    };

    const collect = (
      streamsData: any,
      subsData: any,
      checkPlayable: boolean
    ): { streams: any[]; subtitles: any[] } => {
      const streams: any[] = [];
      const seenStreamUrls = new Set<string>();
      const subtitles: any[] = [];
      const seenSubUrls = new Set<string>();

      const pushSub = (sub: any) => {
        if (!sub || typeof sub.url !== "string" || !/^https?:\/\//i.test(sub.url)) return;
        if (seenSubUrls.has(sub.url)) return;
        seenSubUrls.add(sub.url);
        subtitles.push({
          id: sub.id || `sub_${subtitles.length}`,
          url: sub.url,
          lang: sub.lang || "Unknown",
        });
      };

      if (Array.isArray(streamsData?.streams)) {
        for (const s of streamsData.streams) {
          if (checkPlayable ? !isBrowserPlayableStream(s) : !s?.url) continue;
          if (seenStreamUrls.has(s.url)) continue;
          seenStreamUrls.add(s.url);
          streams.push(s);
          if (Array.isArray(s.subtitles)) {
            for (const sub of s.subtitles) pushSub(sub);
          }
        }
      }
      if (Array.isArray(subsData?.subtitles)) {
        subsData.subtitles.forEach(pushSub);
      }
      return { streams, subtitles };
    };

    const hasUsableStream = (streamsData: any): boolean =>
      Array.isArray(streamsData?.streams) &&
      streamsData.streams.some((s: any) => isBrowserPlayableStream(s));

    // 1) Primary first. Existing 8s timeout kept so a slow-but-working
    // primary is not skipped; fallback worst case is 8s + 6.5s.
    let primary: { streams: any[]; subtitles: any[] } | null = null;
    if (primaryBase) {
      const { streamsData, subsData } = await fetchAddon(primaryBase, 8000);
      primary = collect(streamsData, subsData, false);
      if (hasUsableStream(streamsData)) {
        return NextResponse.json({
          streams: primary.streams,
          subtitles: primary.subtitles.slice(0, 35),
        });
      }
    }

    // 2) Primary unavailable / error / timeout / no usable files:
    // only now try the CNCverse secondary addon.
    if (querySecondary) {
      const { streamsData, subsData } = await fetchAddon(secondaryBase, 6500);
      const secondary = collect(streamsData, subsData, true);
      if (secondary.streams.length > 0) {
        return NextResponse.json({
          streams: secondary.streams,
          subtitles: secondary.subtitles.slice(0, 35),
        });
      }
    }

    // 3) Both empty/unusable. Keep any primary entries as a last resort
    // (old behaviour), otherwise return empty gracefully.
    return NextResponse.json({
      streams: primary?.streams ?? [],
      subtitles: (primary?.subtitles ?? []).slice(0, 35),
    });
  } catch (err) {
    console.warn("Stream addon fetch error:", err);
    return NextResponse.json({ streams: [], subtitles: [] }, { status: 502 });
  }
}
