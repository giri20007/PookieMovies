// Codec helpers: many browsers cannot play HEVC/H.265 natively.
// Prefer H.264 files for the default/recommended pick on those browsers.

export interface CodecFileLike {
  file_name?: string;
  qualityBadge?: string;
  media_info?: { video_codec?: string } | null;
}

export function isHevcFile(q: CodecFileLike): boolean {
  const text = `${q.media_info?.video_codec || ""} ${q.file_name || ""}`.toLowerCase();
  return /hevc|h\.?265|x265|hvc1|hev1/.test(text);
}

export function isH264File(q: CodecFileLike): boolean {
  const text = `${q.media_info?.video_codec || ""} ${q.file_name || ""}`.toLowerCase();
  return /h\.?264|x264|avc/.test(text);
}

let cachedHevcSupport: boolean | null = null;

export function browserSupportsHevc(): boolean {
  if (cachedHevcSupport !== null) return cachedHevcSupport;
  if (typeof window === "undefined" || typeof document === "undefined") return true;
  try {
    const video = document.createElement("video");
    const types = [
      'video/mp4; codecs="hvc1.1.6.L93.B0"',
      'video/mp4; codecs="hev1.1.6.L93.B0"',
      'video/mp4; codecs="hvc1"',
    ];
    cachedHevcSupport = types.some(
      (t) =>
        video.canPlayType(t) === "probably" ||
        video.canPlayType(t) === "maybe" ||
        (typeof MediaSource !== "undefined" && MediaSource.isTypeSupported(t))
    );
  } catch {
    cachedHevcSupport = false;
  }
  return cachedHevcSupport;
}

// Index of the first H.264 file, or -1. Used when HEVC is unsupported.
export function firstH264Index(files: CodecFileLike[]): number {
  return files.findIndex((q) => isH264File(q) && !isHevcFile(q));
}
