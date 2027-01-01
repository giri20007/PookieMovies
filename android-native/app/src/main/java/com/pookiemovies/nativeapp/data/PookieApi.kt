package com.pookiemovies.nativeapp.data

import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.async
import kotlinx.coroutines.coroutineScope
import kotlinx.coroutines.withContext
import kotlinx.serialization.json.Json
import kotlinx.serialization.json.JsonArray
import kotlinx.serialization.json.JsonElement
import kotlinx.serialization.json.JsonObject
import kotlinx.serialization.json.JsonPrimitive
import kotlinx.serialization.json.contentOrNull
import kotlinx.serialization.json.doubleOrNull
import kotlinx.serialization.json.intOrNull
import kotlinx.serialization.json.jsonObject
import kotlinx.serialization.json.longOrNull
import okhttp3.HttpUrl.Companion.toHttpUrl
import okhttp3.OkHttpClient
import okhttp3.Request
import java.util.Calendar
import java.util.concurrent.TimeUnit

object PookieApi {
    const val BASE_URL = "https://pookiemovies.vercel.app"

    private val client = OkHttpClient.Builder()
        .connectTimeout(12, TimeUnit.SECONDS)
        .readTimeout(16, TimeUnit.SECONDS)
        .build()

    private val json = Json { ignoreUnknownKeys = true }

    private fun JsonObject.str(key: String): String {
        val el = this[key] as? JsonPrimitive ?: return ""
        return el.contentOrNull?.trim().orEmpty()
    }

    private fun getJson(path: String, query: Map<String, String>): JsonObject? {
        val builder = (BASE_URL + path).toHttpUrl().newBuilder()
        query.forEach { (k, v) -> if (v.isNotBlank()) builder.addQueryParameter(k, v) }
        val req = Request.Builder()
            .url(builder.build())
            .header("User-Agent", "PookieMoviesApp/2.0-native")
            .build()
        return runCatching {
            client.newCall(req).execute().use { res ->
                if (!res.isSuccessful) return null
                val body = res.body?.string() ?: return null
                json.parseToJsonElement(body).jsonObject
            }
        }.getOrNull()
    }

    private fun parseMedia(obj: JsonObject, fallbackType: String): MediaItem? {
        val id = obj.str("id")
        val title = obj.str("name").ifBlank { obj.str("title") }
        if (id.isBlank() || title.isBlank()) return null

        val type = obj.str("type").ifBlank { fallbackType }
        val yearRaw = obj.str("releaseInfo").ifBlank { obj.str("year") }
        val year = yearRaw.take(4).filter { it.isDigit() }
        val rating = (obj["imdbRating"] as? JsonPrimitive)?.let {
            it.doubleOrNull ?: it.contentOrNull?.toDoubleOrNull()
        } ?: 0.0

        val genres = (obj["genres"] as? JsonArray)
            ?.mapNotNull { (it as? JsonPrimitive)?.contentOrNull?.takeIf(String::isNotBlank) }
            ?: emptyList()
        val cast = (obj["cast"] as? JsonArray)
            ?.mapNotNull { (it as? JsonPrimitive)?.contentOrNull?.takeIf(String::isNotBlank) }
            ?: emptyList()

        val videos = (obj["videos"] as? JsonArray)?.mapNotNull { el ->
            val v = el as? JsonObject ?: return@mapNotNull null
            val vid = v.str("id")
            if (vid.isBlank()) return@mapNotNull null
            EpisodeItem(
                id = vid,
                title = v.str("title").ifBlank { "Episode ${v["episode"]}" },
                season = (v["season"] as? JsonPrimitive)?.intOrNull ?: 1,
                episode = (v["episode"] as? JsonPrimitive)?.intOrNull ?: 1,
                thumbnail = v.str("thumbnail"),
                overview = v.str("overview"),
            )
        } ?: emptyList()

        val tmdbId = (obj["moviedb_id"] as? JsonPrimitive)?.intOrNull
        val imdbRaw = obj.str("imdb_id").ifBlank {
            if (Regex("^tt\\d+$").matches(id)) id else ""
        }
        val fallbackPoster = if (imdbRaw.isNotBlank()) {
            "https://images.metahub.space/poster/medium/$imdbRaw/img"
        } else ""
        val fallbackLogo = if (imdbRaw.isNotBlank()) {
            "https://images.metahub.space/logo/medium/$imdbRaw/img"
        } else ""

        return MediaItem(
            id = id,
            type = if (type == "series") "series" else "movie",
            title = title,
            year = year,
            rating = if (rating in 0.1..9.5) rating else 0.0,
            posterUrl = obj.str("poster").ifBlank { fallbackPoster },
            backdropUrl = obj.str("background").ifBlank { obj.str("poster") },
            logoUrl = obj.str("logo").ifBlank { fallbackLogo },
            overview = obj.str("description"),
            runtime = obj.str("runtime"),
            genres = genres,
            cast = cast,
            tmdbId = tmdbId,
            imdbId = imdbRaw,
            videos = videos,
        )
    }

    suspend fun fetchCatalog(
        type: String = "movie",
        id: String = "latest_movies",
        search: String = "",
        genre: String = "",
        skip: Int = 0,
        source: String = "",
    ): List<MediaItem> = withContext(Dispatchers.IO) {
        val qs = mutableMapOf("type" to type, "id" to id)
        if (search.isNotBlank()) qs["search"] = search
        if (genre.isNotBlank()) qs["genre"] = genre
        if (skip > 0) qs["skip"] = skip.toString()
        if (source.isNotBlank()) qs["source"] = source

        val obj = getJson("/api/stremio/catalog", qs) ?: return@withContext emptyList()
        val metas = obj["metas"] as? JsonArray ?: return@withContext emptyList()
        metas.mapNotNull { (it as? JsonObject)?.let { m -> parseMedia(m, type) } }
    }

    suspend fun fetchHomeSections(): HomeSections = coroutineScope {
        val latestMoviesDef = async { fetchCatalog("movie", "latest_movies") }
        val topMoviesDef = async { fetchCatalog("movie", "top", source = "cinemeta") }
        val latestSeriesDef = async { fetchCatalog("series", "latest_series") }

        val latestMovies = latestMoviesDef.await()
        val topMovies = topMoviesDef.await()
        val latestSeries = latestSeriesDef.await()

        val currentYear = Calendar.getInstance().get(Calendar.YEAR)
        val combinedMovies = (latestMovies + topMovies).distinctBy { it.id.lowercase() }
        val used = mutableSetOf<String>()

        fun takeUnique(items: List<MediaItem>, limit: Int): List<MediaItem> {
            val out = mutableListOf<MediaItem>()
            for (item in items) {
                val key = item.id.lowercase()
                if (key in used) continue
                used += key
                out += item
                if (out.size >= limit) break
            }
            return out
        }

        val hero = combinedMovies.filter { it.backdropUrl.isNotBlank() }.take(6).also {
            used.addAll(it.map { m -> m.id.lowercase() })
        }

        val top10 = takeUnique(
            combinedMovies.sortedWith(
                compareByDescending<MediaItem> { it.rating }
                    .thenByDescending { it.year.toIntOrNull() ?: 0 }
                    .thenBy { it.id }
            ),
            10
        )

        val trending = takeUnique(
            combinedMovies.sortedByDescending { m ->
                val y = m.year.toIntOrNull() ?: 0
                val fresh = if (y in 1900..currentYear) maxOf(0, 20 - (currentYear - y) * 4) else 0
                m.rating * 10.0 + fresh
            },
            14
        )

        val newMovies = takeUnique(
            combinedMovies
                .filter { (it.year.toIntOrNull() ?: 0) <= currentYear }
                .sortedWith(
                    compareByDescending<MediaItem> { it.year.toIntOrNull() ?: 0 }
                        .thenByDescending { it.rating }
                ),
            14
        )

        val newSeries = latestSeries.distinctBy { it.id.lowercase() }.take(14)

        HomeSections(
            hero = hero.ifEmpty { combinedMovies.take(5) },
            top10 = top10.ifEmpty { combinedMovies.take(10) },
            trending = trending.ifEmpty { combinedMovies.drop(2).take(12) },
            newMovies = newMovies.ifEmpty { latestMovies.take(12) },
            newSeries = newSeries,
            genrePool = (combinedMovies + latestSeries).distinctBy { it.id.lowercase() },
        )
    }

    suspend fun fetchMeta(id: String, type: String): MediaItem? = withContext(Dispatchers.IO) {
        val obj = getJson("/api/stremio/meta", mapOf("type" to type, "id" to id))
            ?: return@withContext null
        val meta = obj["meta"] as? JsonObject ?: return@withContext null
        parseMedia(meta, type)
    }

    suspend fun fetchDetailExtras(item: MediaItem): DetailExtras = withContext(Dispatchers.IO) {
        val qs = mutableMapOf("action" to "detail-media", "type" to item.type)
        if (item.tmdbId != null && item.tmdbId > 0) {
            qs["tmdbId"] = item.tmdbId.toString()
        }
        val imdb = item.imdbId.ifBlank { if (Regex("^tt\\d{5,10}$").matches(item.id)) item.id else "" }
        if (imdb.isNotBlank()) qs["imdbId"] = imdb
        if (!qs.containsKey("tmdbId") && !qs.containsKey("imdbId")) {
            return@withContext DetailExtras()
        }

        val obj = getJson("/api/tmdb", qs) ?: return@withContext DetailExtras()
        val backdrops = (obj["backdrops"] as? JsonArray)
            ?.mapNotNull { (it as? JsonPrimitive)?.contentOrNull?.takeIf { u -> u.startsWith("http") } }
            ?: emptyList()
        val cast = (obj["cast"] as? JsonArray)?.mapNotNull { el ->
            val c = el as? JsonObject ?: return@mapNotNull null
            val name = c.str("name")
            if (name.isBlank()) return@mapNotNull null
            CastMember(
                id = (c["id"] as? JsonPrimitive)?.contentOrNull ?: name,
                name = name,
                character = c.str("character"),
                profileUrl = c.str("profileUrl"),
            )
        } ?: emptyList()

        DetailExtras(
            logoUrl = obj.str("logoUrl"),
            backdrops = backdrops,
            cast = cast,
        )
    }

    suspend fun fetchStreams(id: String, type: String): List<StreamOption> =
        withContext(Dispatchers.IO) {
            val obj = getJson("/api/stremio/streams", mapOf("type" to type, "id" to id))
                ?: return@withContext emptyList()
            val globalSubs = parseSubs(obj["subtitles"])
            val rawStreams = obj["streams"] as? JsonArray ?: return@withContext emptyList()

            rawStreams.mapIndexedNotNull { idx, el ->
                val s = el as? JsonObject ?: return@mapIndexedNotNull null
                val url = s.str("url")
                if (!url.startsWith("http")) return@mapIndexedNotNull null

                val hints = s["behaviorHints"] as? JsonObject
                val fileName = hints?.str("filename").orEmpty()
                    .ifBlank { s.str("title").lineSequence().firstOrNull().orEmpty() }
                    .ifBlank { s.str("name").ifBlank { "Stream ${idx + 1}" } }

                val sizeBytes = (s["size_bytes"] as? JsonPrimitive)?.longOrNull
                    ?: (hints?.get("videoSize") as? JsonPrimitive)?.longOrNull
                    ?: 0L

                val itemSubs = parseSubs(s["subtitles"]) + globalSubs
                val quality = FormatParser.qualityBadge(fileName)
                val tags = FormatParser.formatTags(fileName)

                StreamOption(
                    id = "s_$idx",
                    label = s.str("name").ifBlank { quality },
                    qualityBadge = quality,
                    formatTags = tags,
                    fileName = fileName,
                    sizeBytes = sizeBytes,
                    url = url,
                    subtitles = itemSubs.distinctBy { it.url },
                )
            }
        }

    private fun parseSubs(el: JsonElement?): List<SubtitleTrack> {
        val arr = el as? JsonArray ?: return emptyList()
        return arr.mapNotNull { item ->
            val obj = item as? JsonObject ?: return@mapNotNull null
            val url = obj.str("url")
            if (!url.startsWith("http")) return@mapNotNull null
            SubtitleTrack(url = url, lang = obj.str("lang").ifBlank { "en" })
        }
    }
}
