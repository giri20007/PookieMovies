import type { Metadata } from "next";
import { GetAppClient, type ReleaseInfo } from "../../components/GetAppClient";

export const metadata: Metadata = {
  title: "PookieMovies · Android App",
  description:
    "Your movies, living in your pocket. Stream with movi.wasm, sync Watch Together rooms with voice, and grab files 4× faster — wrapped in one tiny Android APK.",
};

const FALLBACK_RELEASE: ReleaseInfo = {
  version: "v1.0.1",
  sizeLabel: "5.2 MB",
  downloadUrl:
    "https://github.com/giri20007/PookieMovies/releases/latest/download/PookieMovies.apk",
  releaseUrl: "https://github.com/giri20007/PookieMovies/releases/latest",
  publishedLabel: "Latest",
};

async function getLatestRelease(): Promise<ReleaseInfo> {
  try {
    const res = await fetch(
      "https://api.github.com/repos/giri20007/PookieMovies/releases/latest",
      {
        headers: {
          Accept: "application/vnd.github+json",
          "User-Agent": "pookiemovies-get-app",
        },
        next: { revalidate: 3600 },
      }
    );
    if (!res.ok) return FALLBACK_RELEASE;
    const data = await res.json();
    const apk = Array.isArray(data?.assets)
      ? data.assets.find((a: any) => String(a?.name || "").endsWith(".apk"))
      : null;

    const sizeBytes = Number(apk?.size || 0);
    const sizeLabel =
      sizeBytes > 0 ? `${(sizeBytes / (1024 * 1024)).toFixed(1)} MB` : "5.2 MB";

    const published = data?.published_at
      ? new Date(data.published_at).toLocaleDateString("en-US", {
          month: "short",
          day: "numeric",
          year: "numeric",
        })
      : "Latest";

    return {
      version: String(data?.tag_name || FALLBACK_RELEASE.version),
      sizeLabel,
      downloadUrl: String(
        apk?.browser_download_url || FALLBACK_RELEASE.downloadUrl
      ),
      releaseUrl: String(data?.html_url || FALLBACK_RELEASE.releaseUrl),
      publishedLabel: published,
    };
  } catch {
    return FALLBACK_RELEASE;
  }
}

export default async function GetAppPage() {
  const release = await getLatestRelease();
  return <GetAppClient release={release} />;
}
