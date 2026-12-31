import { NextRequest, NextResponse } from "next/server";
import {
  getAuthenticatedUser,
  storeGet,
  storeSet,
} from "../../../lib/authServer";

export const dynamic = "force-dynamic";
export const maxDuration = 300;

const PLAYER_USER_AGENTS = [
  "VLC/3.0.20 LibVLC/3.0.20",
  "Lavf/60.16.100",
  "ExoPlayerLib/2.19.1 (Linux;Android 14)",
];

function isPublicStreamUrl(raw: string): URL | null {
  try {
    const parsed = new URL(raw);
    if (parsed.protocol !== "https:" && parsed.protocol !== "http:") {
      return null;
    }
    const host = parsed.hostname.toLowerCase().replace(/^\[|\]$/g, "");
    if (!host || host === "localhost" || host.endsWith(".localhost")) return null;
    if (host.endsWith(".local") || host.endsWith(".internal")) return null;
    // IPv6: block loopback, unspecified, link-local, unique-local, multicast,
    // and IPv4-mapped private addresses.
    if (host.includes(":")) {
      if (
        host === "::1" ||
        host === "::" ||
        host.startsWith("fe8") ||
        host.startsWith("fe9") ||
        host.startsWith("fea") ||
        host.startsWith("feb") ||
        host.startsWith("fc") ||
        host.startsWith("fd") ||
        host.startsWith("ff") ||
        /^::ffff:(127\.|10\.|192\.168\.|169\.254\.|172\.(1[6-9]|2\d|3[0-1])\.)/.test(host)
      ) {
        return null;
      }
      return parsed;
    }
    if (
      /^127\./.test(host) ||
      /^10\./.test(host) ||
      /^0\./.test(host) ||
      /^192\.168\./.test(host) ||
      /^169\.254\./.test(host) ||
      /^172\.(1[6-9]|2\d|3[0-1])\./.test(host) ||
      /^100\.(6[4-9]|[7-9]\d|1[01]\d|12[0-7])\./.test(host) ||
      /^192\.0\.0\./.test(host) ||
      /^198\.1[89]\./.test(host) ||
      /^(22[4-9]|23\d|24\d|25[0-5])\./.test(host)
    ) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

function sanitizeFilename(raw: string, fallbackExt = "mp4"): string {
  const cleaned = raw
    .replace(/[\r\n]/g, " ")
    .replace(/[/\\?%*:|"<>]/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 140);

  const base = cleaned || "PookieM-video";
  if (/\.(mp4|mkv|webm|mov|avi)$/i.test(base)) {
    return base;
  }
  return `${base}.${fallbackExt}`;
}

async function fetchUpstreamMedia(targetUrl: string, rangeHeader?: string | null) {
  let lastRes: Response | null = null;

  for (const ua of PLAYER_USER_AGENTS) {
    const headers: Record<string, string> = {
      "User-Agent": ua,
      Accept: "*/*",
    };
    if (rangeHeader) {
      headers.Range = rangeHeader;
    }

    const controller = new AbortController();
    const connectTimer = setTimeout(() => controller.abort(), 18000);
    try {
      // Manual redirects: every hop is re-validated, so a public URL cannot
      // redirect the proxy to a private/internal address.
      let currentUrl = targetUrl;
      let res: Response | null = null;
      for (let hop = 0; hop <= 5; hop++) {
        res = await fetch(currentUrl, {
          headers,
          redirect: "manual",
          cache: "no-store",
          signal: controller.signal,
        });
        if (![301, 302, 303, 307, 308].includes(res.status)) break;
        const location = res.headers.get("location");
        try {
          await res.body?.cancel();
        } catch {}
        if (!location || hop === 5) {
          res = null;
          break;
        }
        const next = isPublicStreamUrl(new URL(location, currentUrl).toString());
        if (!next) {
          res = null;
          break;
        }
        currentUrl = next.toString();
      }
      clearTimeout(connectTimer);
      if (!res) {
        lastRes = null;
        continue;
      }

      const ct = (res.headers.get("content-type") || "").toLowerCase();
      const isErrorPayload = !res.ok || ct.includes("application/json") || ct.includes("text/html");
      if (!isErrorPayload) {
        return res;
      }

      lastRes = res;
      // Drain failed small error body before trying fallback player User-Agent
      try {
        await res.body?.cancel();
      } catch {}
    } catch {
      clearTimeout(connectTimer);
      lastRes = null;
    }
  }

  return lastRes;
}

const DAILY_PROXY_BYTES_CAP = 4 * 1024 * 1024 * 1024; // 4 GB / user / day via proxy
const DAILY_PROBE_CAP = 200;

function dayKey(userId: string, kind: string): string {
  const day = new Date().toISOString().slice(0, 10).replace(/-/g, "");
  return `pookiem_dl_${kind}_${userId}_${day}`;
}

async function readCounter(key: string): Promise<number> {
  try {
    const raw = await storeGet(key);
    const n = raw ? Number(JSON.parse(raw)?.n) : 0;
    return Number.isFinite(n) && n > 0 ? n : 0;
  } catch {
    return 0;
  }
}

async function addCounter(key: string, amount: number): Promise<void> {
  try {
    const current = await readCounter(key);
    await storeSet(key, JSON.stringify({ n: current + amount }), 2 * 24 * 3600);
  } catch {}
}

export async function GET(req: NextRequest) {
  const user = await getAuthenticatedUser();
  if (!user) {
    return NextResponse.json(
      { error: "Sign in required to download files." },
      { status: 401 }
    );
  }

  const { searchParams } = new URL(req.url);
  const rawUrl = searchParams.get("url") || "";
  const rawName = searchParams.get("name") || "";
  const isProbe = searchParams.get("probe") === "1";

  const parsedUrl = isPublicStreamUrl(rawUrl);
  if (!parsedUrl) {
    return NextResponse.json({ error: "Invalid stream URL." }, { status: 400 });
  }

  const urlExtMatch = parsedUrl.pathname.match(/\.(mp4|mkv|webm|mov|avi)$/i);
  const safeName = sanitizeFilename(
    rawName,
    urlExtMatch ? urlExtMatch[1].toLowerCase() : "mp4"
  );
  const asciiName = safeName.replace(/[^\x20-\x7E]/g, "_").replace(/"/g, "");

  // Per-user daily caps so one free account cannot burn the Vercel tier.
  // Direct (non-proxy) downloads are untouched.
  if (isProbe) {
    const probeKey = dayKey(user.id, "probe");
    if ((await readCounter(probeKey)) >= DAILY_PROBE_CAP) {
      return NextResponse.json(
        { error: "Too many download checks today. Try again tomorrow." },
        { status: 429 }
      );
    }
    await addCounter(probeKey, 1);
  } else {
    const bytesKey = dayKey(user.id, "bytes");
    if ((await readCounter(bytesKey)) >= DAILY_PROXY_BYTES_CAP) {
      return NextResponse.json(
        {
          error:
            "Daily download limit reached for the proxy. Try direct download or tomorrow.",
        },
        { status: 429 }
      );
    }
  }

  const incomingRange = req.headers.get("range");
  const upstream = await fetchUpstreamMedia(
    parsedUrl.toString(),
    isProbe ? "bytes=0-1" : incomingRange
  );

  if (!upstream) {
    return NextResponse.json(
      { error: "Source server did not respond. Please try another file." },
      { status: 502 }
    );
  }

  const upstreamCt = (upstream.headers.get("content-type") || "").toLowerCase();
  if (!upstream.ok || upstreamCt.includes("application/json") || upstreamCt.includes("text/html")) {
    let detail = "Download is not allowed by this source.";
    if (upstreamCt.includes("application/json")) {
      try {
        const errJson = await upstream.json();
        if (errJson?.detail) detail = String(errJson.detail);
      } catch {}
    } else {
      try {
        await upstream.body?.cancel();
      } catch {}
    }
    return NextResponse.json(
      { error: detail },
      { status: upstream.ok ? 403 : upstream.status }
    );
  }

  if (isProbe) {
    let fullLength = upstream.headers.get("content-length") || null;
    const contentRange = upstream.headers.get("content-range") || "";
    const totalMatch = contentRange.match(/\/(\d+)$/);
    if (totalMatch && totalMatch[1]) {
      fullLength = totalMatch[1];
    }
    const acceptRanges =
      upstream.headers.get("accept-ranges") ||
      (upstream.status === 206 || Boolean(totalMatch) ? "bytes" : "");

    try {
      await upstream.body?.cancel();
    } catch {}
    return NextResponse.json({
      ok: true,
      fileName: safeName,
      contentType: upstream.headers.get("content-type") || "application/octet-stream",
      contentLength: fullLength,
      supportsRange: acceptRanges.toLowerCase() === "bytes",
    });
  }

  const outHeaders = new Headers();
  outHeaders.set(
    "Content-Type",
    upstreamCt && !upstreamCt.includes("text/")
      ? upstream.headers.get("content-type") || "application/octet-stream"
      : "application/octet-stream"
  );
  outHeaders.set(
    "Content-Disposition",
    `attachment; filename="${asciiName}"; filename*=UTF-8''${encodeURIComponent(safeName)}`
  );
  outHeaders.set("Cache-Control", "no-store, no-cache, must-revalidate");
  outHeaders.set("X-Content-Type-Options", "nosniff");

  const contentLength = upstream.headers.get("content-length");
  if (contentLength) outHeaders.set("Content-Length", contentLength);

  // Count proxied bytes for this chunk against the daily cap.
  const chunkBytes = contentLength
    ? Number(contentLength)
    : 3 * 1024 * 1024;
  if (Number.isFinite(chunkBytes) && chunkBytes > 0) {
    await addCounter(dayKey(user.id, "bytes"), chunkBytes);
  }

  const acceptRanges = upstream.headers.get("accept-ranges");
  if (acceptRanges) outHeaders.set("Accept-Ranges", acceptRanges);

  const contentRange = upstream.headers.get("content-range");
  if (contentRange) outHeaders.set("Content-Range", contentRange);

  return new NextResponse(upstream.body, {
    status: upstream.status === 206 ? 206 : 200,
    headers: outHeaders,
  });
}
