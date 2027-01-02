package com.pookiemovies.nativeapp.data

import android.app.DownloadManager
import android.content.Context
import android.net.Uri
import android.os.Environment
import androidx.datastore.preferences.core.edit
import androidx.datastore.preferences.core.stringPreferencesKey
import androidx.datastore.preferences.preferencesDataStore
import kotlinx.coroutines.flow.Flow
import kotlinx.coroutines.flow.first
import kotlinx.coroutines.flow.map
import kotlinx.serialization.encodeToString
import kotlinx.serialization.json.Json
import java.io.File

private val Context.pookieStore by preferencesDataStore(name = "pookiemovies_native_prefs")

object AppPreferences {
    private val THEME_KEY = stringPreferencesKey("theme_mode")
    private val DOWNLOADS_KEY = stringPreferencesKey("offline_downloads_v1")
    private val WATCHLIST_KEY = stringPreferencesKey("watchlist_v1")
    private val CONTINUE_KEY = stringPreferencesKey("continue_watching_v1")
    private val SESSION_COOKIE_KEY = stringPreferencesKey("session_cookie_v1")
    private val json = Json { ignoreUnknownKeys = true }

    fun themeMode(context: Context): Flow<String> =
        context.pookieStore.data.map { prefs -> prefs[THEME_KEY] ?: "light" }

    suspend fun setThemeMode(context: Context, mode: String) {
        context.pookieStore.edit { prefs -> prefs[THEME_KEY] = mode }
    }

    fun sessionCookie(context: Context): Flow<String> =
        context.pookieStore.data.map { prefs -> prefs[SESSION_COOKIE_KEY].orEmpty() }

    suspend fun setSessionCookie(context: Context, cookie: String) {
        context.pookieStore.edit { prefs -> prefs[SESSION_COOKIE_KEY] = cookie }
    }

    fun continueWatching(context: Context): Flow<List<ContinueWatchingEntry>> =
        context.pookieStore.data.map { prefs ->
            val raw = prefs[CONTINUE_KEY] ?: return@map emptyList()
            runCatching { json.decodeFromString<List<ContinueWatchingEntry>>(raw) }
                .getOrDefault(emptyList())
                .sortedByDescending { it.updatedAt }
        }

    suspend fun saveProgress(context: Context, entry: ContinueWatchingEntry) {
        if (entry.mediaId.isBlank() || entry.streamUrl.isBlank()) return
        val current = continueWatching(context).first()
            .filterNot { it.mediaId == entry.mediaId }
        val pct = if (entry.durationMs > 0L) entry.positionMs.toFloat() / entry.durationMs else 0f
        val next = if (pct > 0.94f) {
            current
        } else {
            (listOf(entry.copy(updatedAt = System.currentTimeMillis())) + current).take(16)
        }
        context.pookieStore.edit { prefs ->
            prefs[CONTINUE_KEY] = json.encodeToString(next)
        }
    }

    fun watchlist(context: Context): Flow<List<MediaItem>> =
        context.pookieStore.data.map { prefs ->
            val raw = prefs[WATCHLIST_KEY] ?: return@map emptyList()
            runCatching { json.decodeFromString<List<MediaItem>>(raw) }
                .getOrDefault(emptyList())
        }

    suspend fun toggleWatchlist(context: Context, item: MediaItem): Boolean {
        val current = watchlist(context).first()
        val exists = current.any { it.id == item.id }
        val next = if (exists) current.filterNot { it.id == item.id } else listOf(item) + current
        context.pookieStore.edit { prefs ->
            prefs[WATCHLIST_KEY] = json.encodeToString(next)
        }
        return !exists
    }

    fun downloads(context: Context): Flow<List<OfflineDownloadEntry>> =
        context.pookieStore.data.map { prefs ->
            val raw = prefs[DOWNLOADS_KEY] ?: return@map emptyList()
            runCatching { json.decodeFromString<List<OfflineDownloadEntry>>(raw) }
                .getOrDefault(emptyList())
        }

    suspend fun saveDownloads(context: Context, items: List<OfflineDownloadEntry>) {
        context.pookieStore.edit { prefs ->
            prefs[DOWNLOADS_KEY] = json.encodeToString(items)
        }
    }

    suspend fun enqueueDownload(
        context: Context,
        media: MediaItem,
        stream: StreamOption,
    ): OfflineDownloadEntry {
        val safeBase = media.title.replace(Regex("[^a-zA-Z0-9._ -]"), "").trim()
            .ifBlank { "PookieMovie" }
            .take(48)
        val ext = if (stream.fileName.lowercase().contains(".mkv")) "mkv" else "mp4"
        val fileName = "${safeBase}_${stream.qualityBadge.replace(" ", "")}_${System.currentTimeMillis() % 10000}.$ext"

        val dm = context.getSystemService(Context.DOWNLOAD_SERVICE) as DownloadManager
        val request = DownloadManager.Request(Uri.parse(stream.url))
            .setTitle(media.title)
            .setDescription("Downloading ${stream.qualityBadge} for offline playback")
            .setNotificationVisibility(DownloadManager.Request.VISIBILITY_VISIBLE_NOTIFY_COMPLETED)
            .setAllowedOverMetered(true)
            .setAllowedOverRoaming(true)
            .setDestinationInExternalFilesDir(context, Environment.DIRECTORY_MOVIES, fileName)

        val dmId = dm.enqueue(request)
        val destFile = File(context.getExternalFilesDir(Environment.DIRECTORY_MOVIES), fileName)
        val entry = OfflineDownloadEntry(
            id = "${media.id}_${System.currentTimeMillis()}",
            mediaId = media.id,
            title = media.title,
            posterUrl = media.posterUrl,
            qualityBadge = stream.qualityBadge,
            fileName = fileName,
            downloadManagerId = dmId,
            localUri = Uri.fromFile(destFile).toString(),
        )

        val current = downloads(context).first()
        saveDownloads(context, listOf(entry) + current)
        return entry
    }

    suspend fun removeDownload(context: Context, entry: OfflineDownloadEntry) {
        val dm = context.getSystemService(Context.DOWNLOAD_SERVICE) as DownloadManager
        runCatching { dm.remove(entry.downloadManagerId) }
        runCatching {
            val file = File(context.getExternalFilesDir(Environment.DIRECTORY_MOVIES), entry.fileName)
            if (file.exists()) file.delete()
        }
        val next = downloads(context).first().filterNot { it.id == entry.id }
        saveDownloads(context, next)
    }

    data class DownloadProgress(
        val status: Int,
        val bytesDownloaded: Long,
        val bytesTotal: Long,
        val localUri: String,
    )

    fun queryProgress(context: Context, dmId: Long): DownloadProgress? {
        val dm = context.getSystemService(Context.DOWNLOAD_SERVICE) as DownloadManager
        val cursor = dm.query(DownloadManager.Query().setFilterById(dmId)) ?: return null
        cursor.use {
            if (!it.moveToFirst()) return null
            val status = it.getInt(it.getColumnIndexOrThrow(DownloadManager.COLUMN_STATUS))
            val downloaded = it.getLong(it.getColumnIndexOrThrow(DownloadManager.COLUMN_BYTES_DOWNLOADED_SO_FAR))
            val total = it.getLong(it.getColumnIndexOrThrow(DownloadManager.COLUMN_TOTAL_SIZE_BYTES))
            val uri = it.getString(it.getColumnIndexOrThrow(DownloadManager.COLUMN_LOCAL_URI)).orEmpty()
            return DownloadProgress(status, downloaded, total, uri)
        }
    }
}
