package com.pookiemovies.nativeapp

import android.app.Application
import coil.ImageLoader
import coil.ImageLoaderFactory
import coil.disk.DiskCache
import coil.memory.MemoryCache
import okhttp3.OkHttpClient
import java.util.concurrent.TimeUnit

/**
 * Custom Coil ImageLoader tuned for zero-jank 120fps poster scrolling:
 * - 25% app heap memory cache
 * - 150 MB persistent disk cache (posters survive restarts & offline!)
 * - Hardware bitmaps enabled for GPU-only decoding & compositing
 */
class PookieApplication : Application(), ImageLoaderFactory {
    override fun newImageLoader(): ImageLoader {
        val okHttp = OkHttpClient.Builder()
            .connectTimeout(10, TimeUnit.SECONDS)
            .readTimeout(14, TimeUnit.SECONDS)
            .build()

        return ImageLoader.Builder(this)
            .okHttpClient(okHttp)
            .memoryCache {
                MemoryCache.Builder(this)
                    .maxSizePercent(0.25)
                    .build()
            }
            .diskCache {
                DiskCache.Builder()
                    .directory(cacheDir.resolve("pookie_img_cache"))
                    .maxSizeBytes(150L * 1024L * 1024L)
                    .build()
            }
            .allowHardware(true)
            .crossfade(false) // crisp instant paint when hitting memory/disk cache during fast flings
            .respectCacheHeaders(false)
            .build()
    }
}
