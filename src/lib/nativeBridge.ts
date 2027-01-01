export interface NativeSubtitle {
  url: string;
  lang?: string;
}

export interface NativeDownloadItem {
  id: string;
  title: string;
  posterUrl?: string;
  qualityBadge?: string;
  fileName: string;
  localUri: string;
  status: "queued" | "downloading" | "paused" | "completed" | "failed";
  receivedBytes: number;
  totalBytes: number;
}

interface PookieNativePlugin {
  playVideo: (opts: {
    url: string;
    title: string;
    subtitles?: NativeSubtitle[];
  }) => Promise<void>;
  downloadVideo: (opts: {
    url: string;
    title: string;
    fileName?: string;
    posterUrl?: string;
    qualityBadge?: string;
  }) => Promise<{ id: string; dmId: number; fileName: string }>;
  listDownloads: () => Promise<{ items: NativeDownloadItem[] }>;
  deleteDownload: (opts: { id: string }) => Promise<void>;
}

export function getNativePookiePlugin(): PookieNativePlugin | null {
  if (typeof window === "undefined") return null;
  const cap = (window as unknown as {
    Capacitor?: { Plugins?: { PookieNative?: PookieNativePlugin } };
  }).Capacitor;
  const plugin = cap?.Plugins?.PookieNative;
  if (!plugin || typeof plugin.playVideo !== "function") return null;
  return plugin;
}

export async function openNativePlayer(opts: {
  url: string;
  title: string;
  subtitles?: NativeSubtitle[];
}): Promise<boolean> {
  const plugin = getNativePookiePlugin();
  if (!plugin) return false;
  try {
    await plugin.playVideo(opts);
    return true;
  } catch {
    return false;
  }
}

export async function startNativeDownload(opts: {
  url: string;
  title: string;
  fileName?: string;
  posterUrl?: string;
  qualityBadge?: string;
}): Promise<boolean> {
  const plugin = getNativePookiePlugin();
  if (!plugin || typeof plugin.downloadVideo !== "function") return false;
  try {
    await plugin.downloadVideo(opts);
    return true;
  } catch {
    return false;
  }
}
