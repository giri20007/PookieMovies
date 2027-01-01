package com.pookiemovies.nativeapp.data

import kotlinx.serialization.Serializable

@Serializable
data class MediaItem(
    val id: String,
    val type: String = "movie", // "movie" | "series"
    val title: String,
    val year: String = "",
    val rating: Double = 0.0,
    val posterUrl: String = "",
    val backdropUrl: String = "",
    val logoUrl: String = "",
    val overview: String = "",
    val runtime: String = "",
    val genres: List<String> = emptyList(),
    val cast: List<String> = emptyList(),
    val videos: List<EpisodeItem> = emptyList(),
)

@Serializable
data class EpisodeItem(
    val id: String,
    val title: String = "",
    val season: Int = 1,
    val episode: Int = 1,
    val thumbnail: String = "",
    val overview: String = "",
)

@Serializable
data class StreamOption(
    val id: String,
    val label: String,
    val qualityBadge: String,
    val formatTags: List<String> = emptyList(),
    val fileName: String,
    val sizeBytes: Long = 0L,
    val url: String,
    val subtitles: List<SubtitleTrack> = emptyList(),
)

@Serializable
data class SubtitleTrack(
    val url: String,
    val lang: String = "en",
)

@Serializable
data class HomeSections(
    val hero: List<MediaItem>,
    val top10: List<MediaItem>,
    val trending: List<MediaItem>,
    val newMovies: List<MediaItem>,
    val newSeries: List<MediaItem>,
)

@Serializable
data class OfflineDownloadEntry(
    val id: String,
    val mediaId: String,
    val title: String,
    val posterUrl: String = "",
    val qualityBadge: String = "HD",
    val fileName: String,
    val downloadManagerId: Long,
    val localUri: String = "",
    val createdAt: Long = System.currentTimeMillis(),
)

object FormatParser {
    private val res4k = Regex("(^|[^A-Z0-9])(2160P?|4K|UHD)(?=[^A-Z0-9]|$)")
    private val res1080 = Regex("(^|[^A-Z0-9])1080P?(?=[^A-Z0-9]|$)")
    private val res720 = Regex("(^|[^A-Z0-9])720P?(?=[^A-Z0-9]|$)")
    private val res480 = Regex("(^|[^A-Z0-9])480P?(?=[^A-Z0-9]|$)")
    private val tagDv = Regex("(^|[^A-Z0-9])(DV|DOVI|DOLBY[ ._-]*VISION)(?=[^A-Z0-9]|$)")
    private val tagHdr = Regex("(^|[^A-Z0-9])HDR(?:10(?:\\+|P)?)?(?=[^A-Z0-9]|$)")
    private val tagDs4k = Regex("(^|[^A-Z0-9])DS4K(?=[^A-Z0-9]|$)")
    private val tagSdr = Regex("(^|[^A-Z0-9])SDR(?=[^A-Z0-9]|$)")

    fun qualityBadge(fileName: String): String {
        val cleaned = fileName.uppercase().replace("DS4K", " ")
        return when {
            res4k.containsMatchIn(cleaned) -> "4K UHD"
            res1080.containsMatchIn(cleaned) -> "1080p"
            res720.containsMatchIn(cleaned) -> "720p"
            res480.containsMatchIn(cleaned) -> "480p"
            else -> "HD"
        }
    }

    fun formatTags(fileName: String): List<String> {
        val upper = fileName.uppercase()
        val tags = mutableListOf<String>()
        if (tagDv.containsMatchIn(upper)) tags += "DV"
        if (tagHdr.containsMatchIn(upper)) tags += "HDR"
        if (tagDs4k.containsMatchIn(upper)) tags += "DS4K"
        if (tagSdr.containsMatchIn(upper)) tags += "SDR"
        return tags
    }

    fun formatBytes(bytes: Long): String {
        if (bytes <= 0L) return ""
        val gb = bytes / (1024.0 * 1024.0 * 1024.0)
        if (gb >= 1.0) return String.format("%.2f GB", gb)
        val mb = bytes / (1024.0 * 1024.0)
        return String.format("%.0f MB", mb)
    }
}
