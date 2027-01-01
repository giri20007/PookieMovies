"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  AlertCircle,
  CheckCircle2,
  Download,
  Film,
  Pause,
  Play,
  RotateCw,
  Trash2,
  X,
} from "lucide-react";
import { DownloadItem, useDownloads } from "../context/DownloadContext";
import { SectionHeading } from "./SectionHeading";
import {
  getNativePookiePlugin,
  openNativePlayer,
  type NativeDownloadItem,
} from "../lib/nativeBridge";

function formatBytes(bytes: number): string {
  if (!bytes || bytes <= 0) return "0 MB";
  const gb = bytes / (1024 * 1024 * 1024);
  if (gb >= 1) return `${gb.toFixed(2)} GB`;
  const mb = bytes / (1024 * 1024);
  if (mb >= 1) return `${mb.toFixed(1)} MB`;
  const kb = bytes / 1024;
  return `${Math.max(1, Math.round(kb))} KB`;
}

function formatSpeed(bytesPerSec: number): string {
  if (!bytesPerSec || bytesPerSec <= 0) return "";
  const mbps = bytesPerSec / (1024 * 1024);
  if (mbps >= 1) return `${mbps.toFixed(1)} MB/s`;
  const kbps = bytesPerSec / 1024;
  return `${Math.max(1, Math.round(kbps))} KB/s`;
}

function formatEta(seconds: number | null): string {
  if (seconds === null || seconds <= 0) return "";
  const hrs = Math.floor(seconds / 3600);
  const mins = Math.floor((seconds % 3600) / 60);
  const secs = Math.floor(seconds % 60);
  if (hrs > 0) return `${hrs}h ${mins}m left`;
  if (mins > 0) return `${mins}m ${secs}s left`;
  return `${secs}s left`;
}

function formatDateLabel(ts: number): string {
  const diffMs = Date.now() - ts;
  if (diffMs < 60_000) return "Just now";
  const d = new Date(ts);
  const today = new Date();
  if (
    d.getDate() === today.getDate() &&
    d.getMonth() === today.getMonth() &&
    d.getFullYear() === today.getFullYear()
  ) {
    return d.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
  }
  return d.toLocaleDateString([], { month: "short", day: "numeric" });
}

export function DownloadsView() {
  const {
    items,
    pauseDownload,
    resumeDownload,
    cancelDownload,
    retryDownload,
    saveToDevice,
    removeHistoryItem,
    clearCompletedHistory,
  } = useDownloads();

  const [filter, setFilter] = useState<"all" | "active" | "completed">("all");
  const [nativeItems, setNativeItems] = useState<NativeDownloadItem[]>([]);

  useEffect(() => {
    const plugin = getNativePookiePlugin();
    if (!plugin) return;
    let alive = true;
    const poll = async () => {
      try {
        const res = await plugin.listDownloads();
        if (alive && Array.isArray(res?.items)) {
          setNativeItems(res.items);
        }
      } catch {
        // ignore transient errors
      }
    };
    void poll();
    const t = window.setInterval(poll, 1600);
    return () => {
      alive = false;
      window.clearInterval(t);
    };
  }, []);

  const filteredItems = useMemo(() => {
    if (filter === "active") {
      return items.filter(
        (i) =>
          i.status === "preparing" ||
          i.status === "downloading" ||
          i.status === "paused"
      );
    }
    if (filter === "completed") {
      return items.filter((i) => i.status === "completed");
    }
    return items;
  }, [items, filter]);

  const hasFinishedItems = items.some(
    (i) => i.status !== "downloading" && i.status !== "preparing"
  );

  return (
    <section className="rounded-[28px] bg-[#fffafc]/95 border border-[#1b0a12]/10 shadow-[0_14px_40px_rgba(27,10,18,0.06)] p-4 sm:p-7 space-y-5">
      {/* Top Header: Clean Title + Filter Capsule + Clear Action */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3.5">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <Download className="w-5 h-5 text-[#ff4d7c] shrink-0" />
            <SectionHeading title="Downloads" showArrow={false} hideLine />
          </div>

          {hasFinishedItems && (
            <button
              type="button"
              onClick={() => void clearCompletedHistory()}
              className="sm:hidden px-3 py-1.5 rounded-full text-[11px] font-bold text-[#1b0a12]/70 hover:text-[#ff4d7c] bg-[#f8f1f4] border border-[#1b0a12]/10 transition-colors shrink-0"
            >
              Clear finished
            </button>
          )}
        </div>

        <div className="flex items-center justify-between sm:justify-end gap-2.5">
          <div className="inline-flex items-center gap-1 p-1 rounded-full ink-capsule-compact">
            {(
              [
                { id: "all", label: "All" },
                { id: "active", label: "Active" },
                { id: "completed", label: "Saved" },
              ] as const
            ).map((tab) => {
              const active = filter === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setFilter(tab.id)}
                  className={`px-3.5 py-1 rounded-full text-[11px] sm:text-xs font-bold transition-all ${
                    active
                      ? "ink-capsule-compact-pill text-[#fffafc]"
                      : "text-[#fffafc]/65 hover:text-[#fffafc]"
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>

          {hasFinishedItems && (
            <button
              type="button"
              onClick={() => void clearCompletedHistory()}
              className="hidden sm:inline-flex px-3.5 py-1.5 rounded-full text-xs font-bold text-[#1b0a12]/70 hover:text-[#ff4d7c] bg-[#f8f1f4] hover:bg-[#fcebf1] border border-[#1b0a12]/10 transition-colors shrink-0"
            >
              Clear finished
            </button>
          )}
        </div>
      </div>

      {/* Empty State or Cards List */}
      {filteredItems.length === 0 ? (
        <div className="rounded-2xl bg-[#f8f1f4]/80 border border-[#1b0a12]/8 p-8 text-center space-y-3">
          <div className="w-12 h-12 rounded-full bg-[#ff4d7c]/12 text-[#ff4d7c] flex items-center justify-center mx-auto">
            <Download className="w-5 h-5" />
          </div>
          <h3 className="text-base font-extrabold text-[#1b0a12]">
            {items.length === 0
              ? "No downloads yet"
              : filter === "active"
              ? "No active downloads"
              : "No saved downloads yet"}
          </h3>
          <p className="text-xs sm:text-sm text-[#1b0a12]/60 max-w-md mx-auto leading-relaxed">
            Tap Download on any movie file to fetch inside PookieM with live speed &amp; progress, then save directly to Chrome Downloads when finished.
          </p>
          <Link
            href="/search"
            className="inline-flex items-center gap-2 ink-capsule-pill rounded-full px-5 py-2 text-xs font-extrabold text-[#fffafc]"
          >
            Browse Movies
          </Link>
        </div>
      ) : (
        <div className="space-y-3">
          {filteredItems.map((item: DownloadItem) => {
            const isInProgress =
              item.status === "downloading" || item.status === "preparing";
            const isPaused = item.status === "paused";
            const isDone = item.status === "completed";
            const isFailed =
              item.status === "failed" || item.status === "cancelled";

            const pct =
              item.totalBytes > 0
                ? Math.min(100, Math.round((item.receivedBytes / item.totalBytes) * 100))
                : isDone
                ? 100
                : 0;

            const speedText = formatSpeed(item.speedBytesPerSec);
            const etaText = formatEta(item.etaSeconds);

            return (
              <div
                key={item.id}
                className={`rounded-2xl border p-3.5 sm:p-4 space-y-3 transition-all ${
                  isInProgress
                    ? "bg-gradient-to-br from-[#fff5f8] to-[#fffafc] border-[#ff4d7c]/35 shadow-[0_8px_24px_rgba(255,77,124,0.1)]"
                    : "bg-[#f8f1f4]/70 border-[#1b0a12]/8 hover:bg-[#fffafc]"
                }`}
              >
                {/* Upper Row: Poster + Full-Width Info & Progress */}
                <div className="flex items-start gap-3 sm:gap-4">
                  <Link
                    href={`/movie/${encodeURIComponent(item.movieId)}?type=${item.movieType}`}
                    className="w-14 sm:w-16 aspect-[2/3] rounded-xl overflow-hidden bg-[#1b0a12] border border-[#1b0a12]/10 shrink-0 flex items-center justify-center shadow-sm"
                  >
                    {item.posterUrl ? (
                      <img
                        src={item.posterUrl}
                        alt={item.title}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <Film className="w-5 h-5 text-[#ff4d7c]" />
                    )}
                  </Link>

                  <div className="min-w-0 flex-1 space-y-1.5">
                    <div className="flex items-center justify-between gap-2">
                      <Link
                        href={`/movie/${encodeURIComponent(item.movieId)}?type=${item.movieType}`}
                        className="text-sm sm:text-base font-extrabold text-[#1b0a12] truncate hover:text-[#ff4d7c] transition-colors"
                      >
                        {item.title}
                      </Link>
                      <span className="px-2.5 py-0.5 rounded-full bg-[#1b0a12] text-[#fffafc] text-[10px] font-extrabold shrink-0">
                        {item.qualityBadge}
                      </span>
                    </div>

                    <p className="text-xs font-medium text-[#1b0a12]/55 truncate">
                      {item.fileName}
                    </p>

                    {(isInProgress || isPaused) && (
                      <div className="space-y-1.5 pt-1">
                        <div className="w-full h-2 rounded-full bg-[#1b0a12]/10 overflow-hidden">
                          <div
                            className={`h-full rounded-full transition-all duration-300 ${
                              isPaused
                                ? "bg-[#1b0a12]/40"
                                : "bg-gradient-to-r from-[#ff4d7c] to-[#ff7aa0]"
                            }`}
                            style={{
                              width: `${Math.max(item.status === "preparing" ? 6 : 2, pct)}%`,
                            }}
                          />
                        </div>

                        <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 text-[11px] font-bold tabular-nums">
                          <span className="text-[#1b0a12]/75">
                            {item.status === "preparing"
                              ? "Connecting to source..."
                              : item.totalBytes > 0
                              ? `${pct}% · ${formatBytes(item.receivedBytes)} / ${formatBytes(
                                  item.totalBytes
                                )}`
                              : `${formatBytes(item.receivedBytes)} downloaded`}
                          </span>

                          {(speedText || etaText) && isInProgress && (
                            <span className="text-[#ff4d7c]">
                              {[speedText, etaText].filter(Boolean).join(" · ")}
                            </span>
                          )}
                        </div>
                      </div>
                    )}

                    {isDone && (
                      <p className="text-xs font-bold text-[#10894c] inline-flex items-center gap-1.5 pt-0.5 tabular-nums">
                        <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                        <span>
                          {formatBytes(item.totalBytes || item.receivedBytes)} · Ready to save
                        </span>
                      </p>
                    )}

                    {item.error && (isFailed || isPaused) && (
                      <p className="text-[11px] font-semibold text-[#ff4d7c] truncate">
                        {item.error}
                      </p>
                    )}
                  </div>
                </div>

                {/* Clean Footer Action Strip */}
                <div className="pt-2.5 border-t border-[#1b0a12]/8 flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5 text-[11px] font-semibold text-[#1b0a12]/50">
                    {isInProgress && (
                      <>
                        <span className="w-1.5 h-1.5 rounded-full bg-[#ff4d7c] animate-pulse" />
                        <span>Downloading</span>
                        <span>·</span>
                      </>
                    )}
                    {isPaused && (
                      <>
                        <span className="w-1.5 h-1.5 rounded-full bg-[#d97706]" />
                        <span>Paused</span>
                        <span>·</span>
                      </>
                    )}
                    {isFailed && (
                      <span className="inline-flex items-center gap-1 text-[#ff4d7c]">
                        <AlertCircle className="w-3 h-3" />
                        {item.status === "cancelled" ? "Cancelled" : "Failed"}
                        <span className="text-[#1b0a12]/35">·</span>
                      </span>
                    )}
                    <span>{formatDateLabel(item.completedAt || item.updatedAt)}</span>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    {isInProgress && (
                      <>
                        <button
                          type="button"
                          onClick={() => pauseDownload(item.id)}
                          className="px-3 py-1.5 rounded-full bg-[#fffafc] hover:bg-[#1b0a12] text-[#1b0a12] hover:text-[#fffafc] border border-[#1b0a12]/15 text-[11px] font-bold inline-flex items-center gap-1.5 transition-colors"
                        >
                          <Pause className="w-3 h-3" />
                          <span>Pause</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => cancelDownload(item.id)}
                          className="px-3 py-1.5 rounded-full bg-[#fffafc] hover:bg-[#ff4d7c] text-[#1b0a12]/80 hover:text-[#fffafc] border border-[#1b0a12]/15 hover:border-[#ff4d7c] text-[11px] font-bold inline-flex items-center gap-1 transition-colors"
                        >
                          <X className="w-3 h-3" />
                          <span>Cancel</span>
                        </button>
                      </>
                    )}

                    {isPaused && (
                      <>
                        <button
                          type="button"
                          onClick={() => resumeDownload(item.id)}
                          className="px-3.5 py-1.5 rounded-full ink-capsule-pill text-[#fffafc] text-[11px] font-extrabold inline-flex items-center gap-1.5 shadow-[0_4px_12px_rgba(255,77,124,0.3)]"
                        >
                          <Play className="w-3 h-3 fill-current" />
                          <span>Resume</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => void removeHistoryItem(item.id)}
                          className="p-1.5 rounded-full bg-[#fffafc] hover:bg-[#ff4d7c] text-[#1b0a12]/70 hover:text-[#fffafc] border border-[#1b0a12]/15 transition-colors"
                          aria-label={`Remove ${item.title}`}
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </>
                    )}

                    {isFailed && (
                      <>
                        <button
                          type="button"
                          onClick={() => retryDownload(item.id)}
                          className="px-3.5 py-1.5 rounded-full ink-capsule-pill text-[#fffafc] text-[11px] font-extrabold inline-flex items-center gap-1.5 shadow-[0_4px_12px_rgba(255,77,124,0.3)]"
                        >
                          <RotateCw className="w-3 h-3" />
                          <span>Retry</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => void removeHistoryItem(item.id)}
                          className="p-1.5 rounded-full bg-[#fffafc] hover:bg-[#ff4d7c] text-[#1b0a12]/70 hover:text-[#fffafc] border border-[#1b0a12]/15 transition-colors"
                          aria-label={`Delete ${item.title}`}
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </>
                    )}

                    {isDone && (
                      <>
                        <button
                          type="button"
                          onClick={() => void saveToDevice(item.id)}
                          className="px-3.5 py-1.5 rounded-full ink-capsule-pill text-[#fffafc] text-[11px] font-extrabold inline-flex items-center gap-1.5 shadow-[0_4px_12px_rgba(255,77,124,0.3)] hover:brightness-110 active:scale-95 transition-all"
                        >
                          <Download className="w-3 h-3" />
                          <span>{item.hasLocalBlob ? "Save" : "Download"}</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => void removeHistoryItem(item.id)}
                          className="p-1.5 rounded-full bg-[#fffafc] hover:bg-[#ff4d7c] text-[#1b0a12]/70 hover:text-[#fffafc] border border-[#1b0a12]/15 transition-colors"
                          aria-label={`Delete ${item.title} from history`}
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Real Android DownloadManager offline files (visible only inside APK v1.0.2+) */}
      {nativeItems.length > 0 && (
        <div className="space-y-3 pt-2 border-t border-[#1b0a12]/10">
          <p className="font-mono text-[10.5px] font-bold uppercase tracking-[0.16em] text-[#ff4d7c]">
            Saved on Device (Offline Ready)
          </p>
          {nativeItems.map((ni) => {
            const pct =
              ni.totalBytes > 0
                ? Math.min(100, Math.round((ni.receivedBytes / ni.totalBytes) * 100))
                : 0;
            const done = ni.status === "completed";
            return (
              <div
                key={ni.id}
                className="flex items-center justify-between gap-3 rounded-2xl bg-[#f8f1f4] border border-[#1b0a12]/10 p-3.5"
              >
                <div className="min-w-0 flex-1 space-y-1">
                  <div className="text-sm font-bold text-[#1b0a12] truncate">
                    {ni.title}
                  </div>
                  <div className="font-mono text-[11px] text-[#1b0a12]/65">
                    {done
                      ? `Ready offline · ${ni.qualityBadge || "HD"}`
                      : ni.totalBytes > 0
                      ? `${pct}% · ${formatBytes(ni.receivedBytes)} / ${formatBytes(ni.totalBytes)}`
                      : `${ni.status} · ${ni.qualityBadge || "HD"}`}
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  {done && ni.localUri && (
                    <button
                      type="button"
                      onClick={() =>
                        void openNativePlayer({
                          url: ni.localUri,
                          title: ni.title,
                        })
                      }
                      className="px-3.5 py-1.5 rounded-full ink-capsule-pill text-[#fffafc] text-[11px] font-extrabold inline-flex items-center gap-1"
                    >
                      <Play className="w-3 h-3 fill-current" />
                      <span>Play</span>
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={async () => {
                      const plugin = getNativePookiePlugin();
                      if (!plugin) return;
                      await plugin.deleteDownload({ id: ni.id });
                      setNativeItems((prev) => prev.filter((x) => x.id !== ni.id));
                    }}
                    className="p-1.5 rounded-full bg-[#fffafc] hover:bg-[#ff4d7c] text-[#1b0a12]/70 hover:text-[#fffafc] border border-[#1b0a12]/15 transition-colors"
                    aria-label={`Delete ${ni.title}`}
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}
