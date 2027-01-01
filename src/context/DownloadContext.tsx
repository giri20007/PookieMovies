"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import Link from "next/link";
import { CheckCircle2, Download, X } from "lucide-react";
import { MovieMetadata, StreamingQualityOption } from "../types";
import { startNativeDownload } from "../lib/nativeBridge";

export type DownloadStatus =
  | "preparing"
  | "downloading"
  | "paused"
  | "completed"
  | "cancelled"
  | "failed";

export interface DownloadItem {
  id: string;
  movieId: string;
  movieType: "movie" | "series";
  title: string;
  posterUrl?: string | null;
  qualityBadge: string;
  fileName: string;
  streamUrl: string;
  totalBytes: number;
  receivedBytes: number;
  speedBytesPerSec: number;
  etaSeconds: number | null;
  status: DownloadStatus;
  error?: string;
  hasLocalBlob: boolean;
  createdAt: number;
  updatedAt: number;
  completedAt?: number;
}

interface DownloadContextValue {
  items: DownloadItem[];
  activeCount: number;
  startDownload: (opts: {
    movie: MovieMetadata;
    quality: StreamingQualityOption;
  }) => Promise<void>;
  pauseDownload: (id: string) => void;
  resumeDownload: (id: string) => void;
  cancelDownload: (id: string) => void;
  retryDownload: (id: string) => void;
  saveToDevice: (id: string) => Promise<void>;
  removeHistoryItem: (id: string) => Promise<void>;
  clearCompletedHistory: () => Promise<void>;
}

const HISTORY_STORAGE_KEY = "pookiem_download_history_v1";
const IDB_NAME = "pookiem_downloads_db";
const IDB_STORE = "blobs";

const DownloadContext = createContext<DownloadContextValue | null>(null);

function openDownloadDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === "undefined") {
      reject(new Error("IndexedDB unavailable"));
      return;
    }
    const req = indexedDB.open(IDB_NAME, 1);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(IDB_STORE)) {
        db.createObjectStore(IDB_STORE);
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error || new Error("IDB open failed"));
  });
}

async function putBlobInIdb(id: string, blob: Blob): Promise<boolean> {
  try {
    const db = await openDownloadDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(IDB_STORE, "readwrite");
      tx.objectStore(IDB_STORE).put(blob, id);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
    db.close();
    return true;
  } catch {
    return false;
  }
}

async function getBlobFromIdb(id: string): Promise<Blob | null> {
  try {
    const db = await openDownloadDb();
    const res = await new Promise<Blob | null>((resolve, reject) => {
      const tx = db.transaction(IDB_STORE, "readonly");
      const req = tx.objectStore(IDB_STORE).get(id);
      req.onsuccess = () => resolve((req.result as Blob) || null);
      req.onerror = () => reject(req.error);
    });
    db.close();
    return res;
  } catch {
    return null;
  }
}

async function deleteBlobFromIdb(id: string): Promise<void> {
  try {
    const db = await openDownloadDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(IDB_STORE, "readwrite");
      tx.objectStore(IDB_STORE).delete(id);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
    db.close();
  } catch {}
}

function buildSafeFileName(rawName: string, streamUrl: string): string {
  const cleaned = rawName
    .replace(/[\r\n]/g, " ")
    .replace(/[/\\?%*:|"<>]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
  const hasExt = /\.(mp4|mkv|webm|mov|avi)$/i.test(cleaned);
  if (hasExt) return cleaned;
  const match = streamUrl.match(/\.(mp4|mkv|webm|mov|avi)(?:$|\?)/i);
  const ext = match ? match[1].toLowerCase() : "mp4";
  return `${cleaned || "PookieM-video"}.${ext}`;
}

function triggerChromeBlobSave(blob: Blob, fileName: string) {
  if (typeof document === "undefined") return;
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = fileName;
  a.style.display = "none";
  document.body.appendChild(a);
  a.click();
  a.remove();
  window.setTimeout(() => {
    try {
      URL.revokeObjectURL(url);
    } catch {}
  }, 60000);
}

export function DownloadProvider({ children }: { children: React.ReactNode }) {
  const [items, setItems] = useState<DownloadItem[]>([]);
  const [toast, setToast] = useState<{
    id: string;
    title: string;
    status: "started" | "completed" | "failed";
    message?: string;
  } | null>(null);

  const itemsRef = useRef<DownloadItem[]>([]);
  itemsRef.current = items;

  const controllersRef = useRef<Map<string, AbortController>>(new Map());
  const chunkStoreRef = useRef<
    Map<
      string,
      {
        parts: (Blob | null)[];
        chunkSize: number;
        totalBytes: number;
        mimeType: string;
      }
    >
  >(new Map());
  const memoryBlobsRef = useRef<Map<string, Blob>>(new Map());
  const pauseRequestedRef = useRef<Set<string>>(new Set());
  const cancelRequestedRef = useRef<Set<string>>(new Set());
  const toastTimerRef = useRef<number>(0);

  // Restore download history on mount (interrupted in-progress downloads become paused/resumable or failed)
  useEffect(() => {
    try {
      const raw = localStorage.getItem(HISTORY_STORAGE_KEY);
      if (raw) {
        const parsed: DownloadItem[] = JSON.parse(raw);
        if (Array.isArray(parsed)) {
          const normalized = parsed.map((item) =>
            item.status === "downloading" || item.status === "preparing"
              ? {
                  ...item,
                  status: "paused" as DownloadStatus,
                  speedBytesPerSec: 0,
                  etaSeconds: null,
                  error: "Interrupted on reload — tap Resume or Retry",
                }
              : item
          );
          setItems(normalized);
        }
      }
    } catch {}
  }, []);

  const persistHistory = useCallback((next: DownloadItem[]) => {
    try {
      localStorage.setItem(HISTORY_STORAGE_KEY, JSON.stringify(next.slice(0, 60)));
    } catch {}
  }, []);

  const updateItem = useCallback(
    (id: string, updater: (prev: DownloadItem) => DownloadItem) => {
      setItems((prev) => {
        const next = prev.map((it) => (it.id === id ? updater(it) : it));
        persistHistory(next);
        return next;
      });
    },
    [persistHistory]
  );

  const showNotice = useCallback(
    (nextToast: {
      id: string;
      title: string;
      status: "started" | "completed" | "failed";
      message?: string;
    }) => {
      setToast(nextToast);
      if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
      toastTimerRef.current = window.setTimeout(() => {
        setToast(null);
      }, 4200);
    },
    []
  );

  const runDownloadStream = useCallback(
    async (item: DownloadItem, resumeFromStart = false) => {
      const id = item.id;
      if (controllersRef.current.has(id)) return;

      pauseRequestedRef.current.delete(id);
      cancelRequestedRef.current.delete(id);

      const CHUNK_SIZE = 3 * 1024 * 1024; // 3 MB per Range chunk
      const CONCURRENCY = 4;

      if (resumeFromStart) {
        chunkStoreRef.current.delete(id);
      }

      const existingStore = chunkStoreRef.current.get(id);
      const alreadyBytes = existingStore
        ? existingStore.parts.reduce((acc, p) => acc + (p ? p.size : 0), 0)
        : 0;

      const controller = new AbortController();
      controllersRef.current.set(id, controller);

      let latestReceivedBytes = alreadyBytes;

      updateItem(id, (prev) => ({
        ...prev,
        status: "preparing",
        receivedBytes: alreadyBytes,
        speedBytesPerSec: 0,
        etaSeconds: null,
        error: undefined,
        updatedAt: Date.now(),
      }));

      try {
        const params = new URLSearchParams({
          url: item.streamUrl,
          name: item.fileName,
        });

        // 1. Probe exact file size, MIME type & Range support via same-origin /api/download
        const probeRes = await fetch(`/api/download?${params.toString()}&probe=1`, {
          signal: controller.signal,
        });
        if (!probeRes.ok) {
          let errMsg = "Download failed from this source.";
          try {
            const j = await probeRes.json();
            if (j?.error) errMsg = String(j.error);
          } catch {}
          throw new Error(errMsg);
        }

        const probeInfo = await probeRes.json();
        const totalBytes =
          Number(probeInfo?.contentLength || "0") || item.totalBytes || 0;
        const mimeType =
          String(probeInfo?.contentType || "") || "application/octet-stream";
        const supportsRange = Boolean(probeInfo?.supportsRange) && totalBytes > CHUNK_SIZE;

        // 2. Check if direct browser fetch with Range works cleanly (avoids proxy bottleneck!)
        let useDirectFetch = false;
        if (supportsRange) {
          try {
            const testEnd = Math.min(totalBytes - 1, 65535);
            const directProbe = await fetch(item.streamUrl, {
              headers: {
                Accept: "*/*",
                Range: `bytes=0-${testEnd}`,
              },
              signal: controller.signal,
            });
            const dct = (directProbe.headers.get("content-type") || "").toLowerCase();
            if (
              directProbe.status === 206 &&
              !dct.includes("application/json") &&
              !dct.includes("text/html")
            ) {
              useDirectFetch = true;
            }
            try {
              await directProbe.body?.cancel();
            } catch {}
          } catch {
            useDirectFetch = false;
          }
        }

        let finalBlob: Blob;

        if (supportsRange) {
          const numChunks = Math.ceil(totalBytes / CHUNK_SIZE);
          let store = chunkStoreRef.current.get(id);
          if (!store || store.totalBytes !== totalBytes || store.parts.length !== numChunks) {
            store = {
              parts: new Array(numChunks).fill(null),
              chunkSize: CHUNK_SIZE,
              totalBytes,
              mimeType,
            };
            chunkStoreRef.current.set(id, store);
          }

          const pendingIndices: number[] = [];
          let completedBytes = 0;
          for (let i = 0; i < numChunks; i++) {
            const existing = store.parts[i];
            if (existing) {
              completedBytes += existing.size;
            } else {
              pendingIndices.push(i);
            }
          }

          latestReceivedBytes = completedBytes;
          updateItem(id, (prev) => ({
            ...prev,
            status: "downloading",
            totalBytes,
            receivedBytes: completedBytes,
            updatedAt: Date.now(),
          }));

          const inFlightByWorker: Record<number, number> = {};
          let lastUiTick = Date.now();
          let lastUiBytes = completedBytes;
          let smoothedSpeed = 0;

          const reportProgress = (force = false) => {
            const inFlightSum = Object.values(inFlightByWorker).reduce(
              (a, b) => a + b,
              0
            );
            const currentTotal = Math.min(totalBytes, completedBytes + inFlightSum);
            latestReceivedBytes = currentTotal;

            const now = Date.now();
            const elapsedMs = now - lastUiTick;
            if (!force && elapsedMs < 300) return;

            const deltaBytes = Math.max(0, currentTotal - lastUiBytes);
            const instantSpeed =
              elapsedMs > 0 ? Math.round((deltaBytes / elapsedMs) * 1000) : 0;
            smoothedSpeed =
              smoothedSpeed > 0
                ? Math.round(smoothedSpeed * 0.55 + instantSpeed * 0.45)
                : instantSpeed;

            const eta =
              totalBytes > currentTotal && smoothedSpeed > 0
                ? Math.ceil((totalBytes - currentTotal) / smoothedSpeed)
                : null;

            lastUiTick = now;
            lastUiBytes = currentTotal;

            updateItem(id, (prev) => ({
              ...prev,
              status: "downloading",
              totalBytes,
              receivedBytes: currentTotal,
              speedBytesPerSec: smoothedSpeed,
              etaSeconds: eta,
              updatedAt: now,
            }));
          };

          const fetchSingleChunk = async (
            chunkIdx: number,
            workerId: number
          ): Promise<ArrayBuffer> => {
            const start = chunkIdx * CHUNK_SIZE;
            const end = Math.min(totalBytes - 1, start + CHUNK_SIZE - 1);
            const expectedLen = end - start + 1;
            const rangeVal = `bytes=${start}-${end}`;

            let attempt = 0;
            while (attempt < 4) {
              if (controller.signal.aborted) {
                throw new DOMException("Aborted", "AbortError");
              }
              attempt += 1;
              inFlightByWorker[workerId] = 0;
              const useProxyNow = !useDirectFetch || attempt >= 2;
              const target = useProxyNow
                ? `/api/download?${params.toString()}`
                : item.streamUrl;

              try {
                const res = await fetch(target, {
                  headers: {
                    Accept: "*/*",
                    Range: rangeVal,
                  },
                  signal: controller.signal,
                });

                const ct = (res.headers.get("content-type") || "").toLowerCase();
                if (
                  !res.ok ||
                  !res.body ||
                  ct.includes("application/json") ||
                  ct.includes("text/html")
                ) {
                  try {
                    await res.body?.cancel();
                  } catch {}
                  if (useDirectFetch && attempt === 1) {
                    useDirectFetch = false;
                  }
                  continue;
                }

                // If server ignored Range and returned 200 full stream unexpectedly
                if (res.status === 200 && chunkIdx !== 0) {
                  try {
                    await res.body?.cancel();
                  } catch {}
                  throw new Error("Server stopped supporting byte ranges.");
                }

                const reader = res.body.getReader();
                const out = new Uint8Array(expectedLen);
                let offset = 0;

                while (true) {
                  const { done, value } = await reader.read();
                  if (done) break;
                  if (value && value.byteLength > 0) {
                    if (offset + value.byteLength <= out.byteLength) {
                      out.set(value, offset);
                    } else {
                      // Defensive slice if server sent slightly more bytes
                      const fit = value.subarray(0, out.byteLength - offset);
                      out.set(fit, offset);
                      offset += fit.byteLength;
                      inFlightByWorker[workerId] = offset;
                      reportProgress(false);
                      try {
                        await reader.cancel();
                      } catch {}
                      break;
                    }
                    offset += value.byteLength;
                    inFlightByWorker[workerId] = offset;
                    reportProgress(false);
                  }
                }

                if (offset < expectedLen) {
                  continue;
                }

                return out.buffer;
              } catch (err: any) {
                if (err?.name === "AbortError" || controller.signal.aborted) {
                  throw err;
                }
                if (attempt >= 4) throw err;
                await new Promise((r) => setTimeout(r, 350 * attempt));
              }
            }
            throw new Error("Chunk download failed after retries.");
          };

          const workerCount = Math.min(CONCURRENCY, Math.max(1, pendingIndices.length));
          const workers = Array.from({ length: workerCount }, async (_, workerId) => {
            while (pendingIndices.length > 0) {
              if (controller.signal.aborted) return;
              const nextIdx = pendingIndices.shift();
              if (nextIdx === undefined) break;

              const buf = await fetchSingleChunk(nextIdx, workerId);
              if (controller.signal.aborted) return;

              store!.parts[nextIdx] = new Blob([buf]);
              inFlightByWorker[workerId] = 0;
              completedBytes += buf.byteLength;
              reportProgress(true);
            }
          });

          await Promise.all(workers);

          if (controller.signal.aborted) {
            throw new DOMException("Aborted", "AbortError");
          }

          finalBlob = new Blob(store.parts as Blob[], { type: mimeType });
          chunkStoreRef.current.delete(id);
        } else {
          // Single continuous stream fallback when Range isn't available
          const res = await fetch(`/api/download?${params.toString()}`, {
            signal: controller.signal,
          });
          if (!res.ok || !res.body) {
            throw new Error("Download failed from this source.");
          }

          const cl = Number(res.headers.get("content-length") || "0") || totalBytes;
          updateItem(id, (prev) => ({
            ...prev,
            status: "downloading",
            totalBytes: cl || prev.totalBytes,
            receivedBytes: 0,
            updatedAt: Date.now(),
          }));

          const reader = res.body.getReader();
          const streamedParts: ArrayBuffer[] = [];
          let received = 0;
          let lastUiTick = Date.now();
          let bytesSinceLastTick = 0;

          while (true) {
            const { done, value } = await reader.read();
            if (done) break;
            if (value && value.byteLength > 0) {
              const copy = new Uint8Array(value.byteLength);
              copy.set(value);
              streamedParts.push(copy.buffer);
              received += value.byteLength;
              bytesSinceLastTick += value.byteLength;
              latestReceivedBytes = received;

              const now = Date.now();
              const elapsedMs = now - lastUiTick;
              if (elapsedMs >= 320) {
                const speed = Math.round((bytesSinceLastTick / elapsedMs) * 1000);
                const eta =
                  cl > received && speed > 0 ? Math.ceil((cl - received) / speed) : null;
                lastUiTick = now;
                bytesSinceLastTick = 0;

                updateItem(id, (prev) => ({
                  ...prev,
                  status: "downloading",
                  totalBytes: cl || prev.totalBytes,
                  receivedBytes: received,
                  speedBytesPerSec: speed,
                  etaSeconds: eta,
                  updatedAt: now,
                }));
              }
            }
          }

          finalBlob = new Blob(streamedParts, { type: mimeType });
        }

        const savedIdb = await putBlobInIdb(id, finalBlob);
        if (!savedIdb || finalBlob.size <= 300 * 1024 * 1024) {
          memoryBlobsRef.current.set(id, finalBlob);
        }

        updateItem(id, (prev) => ({
          ...prev,
          status: "completed",
          totalBytes: finalBlob.size || prev.totalBytes || latestReceivedBytes,
          receivedBytes: finalBlob.size || latestReceivedBytes,
          speedBytesPerSec: 0,
          etaSeconds: 0,
          hasLocalBlob: savedIdb || memoryBlobsRef.current.has(id),
          completedAt: Date.now(),
          updatedAt: Date.now(),
        }));

        triggerChromeBlobSave(finalBlob, item.fileName);

        showNotice({
          id,
          title: item.title,
          status: "completed",
          message: "Saved to Chrome Downloads",
        });
      } catch (err: any) {
        if (err?.name === "AbortError") {
          if (cancelRequestedRef.current.has(id)) {
            chunkStoreRef.current.delete(id);
            updateItem(id, (prev) => ({
              ...prev,
              status: "cancelled",
              speedBytesPerSec: 0,
              etaSeconds: null,
              updatedAt: Date.now(),
            }));
          } else if (pauseRequestedRef.current.has(id)) {
            updateItem(id, (prev) => ({
              ...prev,
              status: "paused",
              receivedBytes: latestReceivedBytes,
              speedBytesPerSec: 0,
              etaSeconds: null,
              updatedAt: Date.now(),
            }));
          }
          return;
        }

        chunkStoreRef.current.delete(id);
        const msg = err?.message ? String(err.message) : "Download failed.";
        updateItem(id, (prev) => ({
          ...prev,
          status: "failed",
          speedBytesPerSec: 0,
          etaSeconds: null,
          error: msg,
          updatedAt: Date.now(),
        }));
        showNotice({
          id,
          title: item.title,
          status: "failed",
          message: msg,
        });
      } finally {
        controllersRef.current.delete(id);
        pauseRequestedRef.current.delete(id);
        cancelRequestedRef.current.delete(id);
      }
    },
    [updateItem, showNotice]
  );

  const startDownload = useCallback(
    async ({
      movie,
      quality,
    }: {
      movie: MovieMetadata;
      quality: StreamingQualityOption;
    }) => {
      if (!quality?.streamUrl) return;
      const safeName = buildSafeFileName(
        quality.file_name || movie.cleanTitle || "video",
        quality.streamUrl
      );
      const id = `${movie.id}_${quality.id}_${Date.now()}`;

      // Inside the Android APK (v1.0.2+), save directly as a real file via DownloadManager
      // so huge movies work offline with notification progress & zero IndexedDB crashes.
      const nativeQueued = await startNativeDownload({
        url: quality.streamUrl,
        title: movie.cleanTitle || safeName,
        fileName: safeName,
        posterUrl: movie.posterUrl || movie.backdropUrl || "",
        qualityBadge: quality.qualityBadge || "HD",
      });
      if (nativeQueued) {
        showNotice({
          id,
          title: movie.cleanTitle || safeName,
          status: "started",
          message: "Saving offline file to device (check notifications)",
        });
        return;
      }
      const newItem: DownloadItem = {
        id,
        movieId: movie.id,
        movieType: movie.type || "movie",
        title: movie.cleanTitle || safeName,
        posterUrl: movie.posterUrl || movie.backdropUrl || null,
        qualityBadge: quality.qualityBadge || "HD",
        fileName: safeName,
        streamUrl: quality.streamUrl,
        totalBytes: quality.file_size || 0,
        receivedBytes: 0,
        speedBytesPerSec: 0,
        etaSeconds: null,
        status: "preparing",
        hasLocalBlob: false,
        createdAt: Date.now(),
        updatedAt: Date.now(),
      };

      setItems((prev) => {
        const next = [newItem, ...prev];
        persistHistory(next);
        return next;
      });

      showNotice({
        id,
        title: newItem.title,
        status: "started",
        message: "Downloading inside PookieM...",
      });

      void runDownloadStream(newItem, true);
    },
    [persistHistory, runDownloadStream, showNotice]
  );

  const pauseDownload = useCallback((id: string) => {
    const ctrl = controllersRef.current.get(id);
    if (!ctrl) return;
    pauseRequestedRef.current.add(id);
    ctrl.abort();
  }, []);

  const resumeDownload = useCallback(
    (id: string) => {
      const target = itemsRef.current.find((i) => i.id === id);
      if (!target) return;
      const hasChunks = Boolean(chunkStoreRef.current.get(id));
      void runDownloadStream(target, !hasChunks);
    },
    [runDownloadStream]
  );

  const cancelDownload = useCallback((id: string) => {
    const ctrl = controllersRef.current.get(id);
    if (ctrl) {
      cancelRequestedRef.current.add(id);
      ctrl.abort();
    } else {
      chunkStoreRef.current.delete(id);
      updateItem(id, (prev) => ({
        ...prev,
        status: "cancelled",
        speedBytesPerSec: 0,
        etaSeconds: null,
        updatedAt: Date.now(),
      }));
    }
  }, [updateItem]);

  const retryDownload = useCallback(
    (id: string) => {
      const target = itemsRef.current.find((i) => i.id === id);
      if (!target) return;
      void runDownloadStream(target, true);
    },
    [runDownloadStream]
  );

  const saveToDevice = useCallback(
    async (id: string) => {
      const target = itemsRef.current.find((i) => i.id === id);
      if (!target) return;
      let blob = memoryBlobsRef.current.get(id) || (await getBlobFromIdb(id));
      if (blob) {
        memoryBlobsRef.current.set(id, blob);
        triggerChromeBlobSave(blob, target.fileName);
        showNotice({
          id,
          title: target.title,
          status: "completed",
          message: "Saved to Chrome Downloads",
        });
      } else {
        // Blob expired/cleared from storage -> re-download cleanly
        void runDownloadStream(target, true);
      }
    },
    [runDownloadStream, showNotice]
  );

  const removeHistoryItem = useCallback(
    async (id: string) => {
      const ctrl = controllersRef.current.get(id);
      if (ctrl) {
        cancelRequestedRef.current.add(id);
        ctrl.abort();
      }
      chunkStoreRef.current.delete(id);
      memoryBlobsRef.current.delete(id);
      await deleteBlobFromIdb(id);
      setItems((prev) => {
        const next = prev.filter((i) => i.id !== id);
        persistHistory(next);
        return next;
      });
    },
    [persistHistory]
  );

  const clearCompletedHistory = useCallback(async () => {
    const removable = itemsRef.current.filter(
      (i) => i.status !== "downloading" && i.status !== "preparing"
    );
    await Promise.all(removable.map((i) => deleteBlobFromIdb(i.id)));
    removable.forEach((i) => {
      memoryBlobsRef.current.delete(i.id);
      chunkStoreRef.current.delete(i.id);
    });
    setItems((prev) => {
      const next = prev.filter(
        (i) => i.status === "downloading" || i.status === "preparing"
      );
      persistHistory(next);
      return next;
    });
  }, [persistHistory]);

  const activeCount = useMemo(
    () =>
      items.filter(
        (i) => i.status === "downloading" || i.status === "preparing"
      ).length,
    [items]
  );

  return (
    <DownloadContext.Provider
      value={{
        items,
        activeCount,
        startDownload,
        pauseDownload,
        resumeDownload,
        cancelDownload,
        retryDownload,
        saveToDevice,
        removeHistoryItem,
        clearCompletedHistory,
      }}
    >
      {children}

      {/* Floating Download Status Toast (visible across all pages) */}
      {toast && (
        <div className="fixed bottom-24 left-1/2 -translate-x-1/2 z-[60] max-w-[92vw] w-auto">
          <div className="ink-capsule px-4 py-2.5 rounded-full flex items-center gap-3 shadow-[0_14px_34px_rgba(27,10,18,0.45)] text-[#fffafc]">
            {toast.status === "completed" ? (
              <CheckCircle2 className="w-4 h-4 text-[#ff7aa0] shrink-0" />
            ) : (
              <Download className="w-4 h-4 text-[#ff4d7c] shrink-0 animate-bounce" />
            )}
            <div className="min-w-0">
              <p className="text-xs font-extrabold truncate max-w-[175px] sm:max-w-[240px]">
                {toast.title}
              </p>
              {toast.message && (
                <p className="text-[10px] font-semibold text-[#f7dce6]/80 truncate">
                  {toast.message}
                </p>
              )}
            </div>
            <Link
              href="/?tab=downloads"
              onClick={() => setToast(null)}
              className="ink-capsule-pill px-3 py-1 rounded-full text-[11px] font-extrabold text-[#fffafc] shrink-0"
            >
              Downloads
            </Link>
            <button
              type="button"
              onClick={() => setToast(null)}
              className="p-1 rounded-full text-white/60 hover:text-white"
              aria-label="Close download alert"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      )}
    </DownloadContext.Provider>
  );
}

export function useDownloads() {
  const ctx = useContext(DownloadContext);
  if (!ctx) {
    throw new Error("useDownloads must be used within DownloadProvider");
  }
  return ctx;
}
