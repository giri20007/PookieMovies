package com.pookiemovies.nativeapp.ui.screens

import android.app.DownloadManager
import android.content.Intent
import android.net.Uri
import android.widget.Toast
import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.aspectRatio
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.LazyRow
import androidx.compose.foundation.lazy.grid.GridCells
import androidx.compose.foundation.lazy.grid.LazyVerticalGrid
import androidx.compose.foundation.lazy.grid.items
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.lazy.itemsIndexed
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.KeyboardActions
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.rounded.Bookmark
import androidx.compose.material.icons.rounded.Delete
import androidx.compose.material.icons.rounded.Download
import androidx.compose.material.icons.rounded.Movie
import androidx.compose.material.icons.rounded.OpenInNew
import androidx.compose.material.icons.rounded.PlayArrow
import androidx.compose.material.icons.rounded.Search
import androidx.compose.material.icons.rounded.Star
import androidx.compose.material.icons.rounded.WifiOff
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.CircularProgressIndicator
import androidx.compose.material3.Icon
import androidx.compose.material3.LinearProgressIndicator
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.OutlinedTextFieldDefaults
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.input.ImeAction
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import coil.compose.AsyncImage
import com.pookiemovies.nativeapp.BuildConfig
import com.pookiemovies.nativeapp.data.AppPreferences
import com.pookiemovies.nativeapp.data.FormatParser
import com.pookiemovies.nativeapp.data.HomeSections
import com.pookiemovies.nativeapp.data.MediaItem
import com.pookiemovies.nativeapp.data.OfflineDownloadEntry
import com.pookiemovies.nativeapp.data.PookieApi
import com.pookiemovies.nativeapp.data.StreamOption
import com.pookiemovies.nativeapp.ui.components.MediaPosterCard
import com.pookiemovies.nativeapp.ui.components.PookieMWordmark
import com.pookiemovies.nativeapp.ui.components.SectionHeadingNative
import com.pookiemovies.nativeapp.ui.components.ThemeTogglePill
import com.pookiemovies.nativeapp.ui.components.Top10PosterCard
import com.pookiemovies.nativeapp.ui.player.PlayerActivity
import com.pookiemovies.nativeapp.ui.theme.LocalPookiePalette
import kotlinx.coroutines.delay
import kotlinx.coroutines.launch

@Composable
fun HomeScreen(
    sections: HomeSections?,
    loading: Boolean,
    errorOffline: Boolean,
    onRetry: () -> Unit,
    onOpenDownloads: () -> Unit,
    onOpenMedia: (MediaItem) -> Unit,
) {
    val palette = LocalPookiePalette.current

    if (loading && sections == null) {
        Box(
            modifier = Modifier.fillMaxSize(),
            contentAlignment = Alignment.Center,
        ) {
            Column(horizontalAlignment = Alignment.CenterHorizontally) {
                PookieMWordmark(fontSize = 40.sp)
                Spacer(modifier = Modifier.height(18.dp))
                CircularProgressIndicator(color = palette.accent, strokeWidth = 3.dp)
            }
        }
        return
    }

    if (errorOffline && sections == null) {
        Box(
            modifier = Modifier
                .fillMaxSize()
                .padding(24.dp),
            contentAlignment = Alignment.Center,
        ) {
            Surface(
                shape = RoundedCornerShape(26.dp),
                color = palette.surface,
                border = BorderStroke(1.dp, palette.border),
            ) {
                Column(
                    modifier = Modifier.padding(24.dp),
                    horizontalAlignment = Alignment.CenterHorizontally,
                ) {
                    Icon(
                        imageVector = Icons.Rounded.WifiOff,
                        contentDescription = null,
                        tint = palette.accent,
                        modifier = Modifier.size(38.dp),
                    )
                    Spacer(modifier = Modifier.height(12.dp))
                    Text(
                        text = "You're Offline",
                        color = palette.ink,
                        fontSize = 20.sp,
                        fontWeight = FontWeight.Black,
                    )
                    Spacer(modifier = Modifier.height(6.dp))
                    Text(
                        text = "Open your downloaded movies right away, or retry once you're back online.",
                        color = palette.inkMuted,
                        fontSize = 13.sp,
                        textAlign = TextAlign.Center,
                    )
                    Spacer(modifier = Modifier.height(18.dp))
                    Row(horizontalArrangement = Arrangement.spacedBy(10.dp)) {
                        Button(
                            onClick = onOpenDownloads,
                            colors = ButtonDefaults.buttonColors(containerColor = palette.accent),
                            shape = CircleShape,
                        ) {
                            Text("Offline Library", fontWeight = FontWeight.Bold)
                        }
                        OutlinedButton(
                            onClick = onRetry,
                            shape = CircleShape,
                            border = BorderStroke(1.dp, palette.border),
                        ) {
                            Text("Retry", color = palette.ink, fontWeight = FontWeight.Bold)
                        }
                    }
                }
            }
        }
        return
    }

    val data = sections ?: return
    val featured = data.hero.firstOrNull()

    LazyColumn(
        modifier = Modifier.fillMaxSize(),
        contentPadding = PaddingValues(top = 74.dp, bottom = 108.dp),
        verticalArrangement = Arrangement.spacedBy(24.dp),
    ) {
        item {
            Column(
                modifier = Modifier
                    .fillMaxWidth()
                    .padding(horizontal = 16.dp),
                horizontalAlignment = Alignment.CenterHorizontally,
            ) {
                PookieMWordmark(fontSize = 40.sp)
                Spacer(modifier = Modifier.height(14.dp))
                if (featured != null) {
                    HeroBannerCard(item = featured, onClick = { onOpenMedia(featured) })
                }
            }
        }

        if (data.top10.isNotEmpty()) {
            item {
                Column(verticalArrangement = Arrangement.spacedBy(12.dp)) {
                    SectionHeadingNative(
                        title = "Top 10 Today",
                        modifier = Modifier.padding(horizontal = 16.dp),
                    )
                    LazyRow(
                        contentPadding = PaddingValues(horizontal = 16.dp),
                        horizontalArrangement = Arrangement.spacedBy(12.dp),
                    ) {
                        itemsIndexed(data.top10, key = { _, m -> "t10_${m.id}" }) { idx, movie ->
                            Top10PosterCard(
                                item = movie,
                                rank = idx + 1,
                                onClick = { onOpenMedia(movie) },
                            )
                        }
                    }
                }
            }
        }

        if (data.trending.isNotEmpty()) {
            item {
                MediaRailSection(
                    title = "Trending Now",
                    items = data.trending,
                    onOpenMedia = onOpenMedia,
                )
            }
        }

        if (data.newMovies.isNotEmpty()) {
            item {
                MediaRailSection(
                    title = "New Movies",
                    items = data.newMovies,
                    onOpenMedia = onOpenMedia,
                )
            }
        }

        if (data.newSeries.isNotEmpty()) {
            item {
                MediaRailSection(
                    title = "Series",
                    items = data.newSeries,
                    onOpenMedia = onOpenMedia,
                )
            }
        }

        item {
            Column(
                modifier = Modifier
                    .fillMaxWidth()
                    .padding(top = 12.dp),
                horizontalAlignment = Alignment.CenterHorizontally,
            ) {
                PookieMWordmark(fontSize = 46.sp, isFooter = true)
                Spacer(modifier = Modifier.height(6.dp))
                Text(
                    text = "Native Android · Media3 ExoPlayer · Zero Ads",
                    color = palette.inkSubtle,
                    fontSize = 11.sp,
                )
            }
        }
    }
}

@Composable
private fun HeroBannerCard(
    item: MediaItem,
    onClick: () -> Unit,
) {
    val palette = LocalPookiePalette.current
    Box(
        modifier = Modifier
            .fillMaxWidth()
            .aspectRatio(16f / 11f)
            .clip(RoundedCornerShape(26.dp))
            .background(Color(0xFF1A0912))
            .border(
                width = 1.5.dp,
                color = if (palette.isDark) Color(0x3DFFFFFF) else Color(0xFF1B0A12),
                shape = RoundedCornerShape(26.dp),
            )
            .clickable { onClick() },
    ) {
        AsyncImage(
            model = item.backdropUrl.ifBlank { item.posterUrl },
            contentDescription = item.title,
            contentScale = ContentScale.Crop,
            modifier = Modifier.fillMaxSize(),
        )
        Box(
            modifier = Modifier
                .fillMaxSize()
                .background(
                    Brush.verticalGradient(
                        0.0f to Color.Transparent,
                        0.45f to Color(0x551B0A12),
                        1.0f to Color(0xF01B0A12),
                    )
                ),
        )
        Column(
            modifier = Modifier
                .align(Alignment.BottomStart)
                .padding(18.dp),
            verticalArrangement = Arrangement.spacedBy(8.dp),
        ) {
            Row(
                verticalAlignment = Alignment.CenterVertically,
                horizontalArrangement = Arrangement.spacedBy(8.dp),
            ) {
                if (item.rating > 0.0) {
                    Row(
                        modifier = Modifier
                            .clip(CircleShape)
                            .background(Color(0xCC1B0A12))
                            .padding(horizontal = 8.dp, vertical = 3.dp),
                        verticalAlignment = Alignment.CenterVertically,
                        horizontalArrangement = Arrangement.spacedBy(4.dp),
                    ) {
                        Icon(
                            imageVector = Icons.Rounded.Star,
                            contentDescription = null,
                            tint = Color(0xFFFF4D7C),
                            modifier = Modifier.size(11.dp),
                        )
                        Text(
                            text = String.format("%.1f", item.rating),
                            color = Color.White,
                            fontSize = 11.sp,
                            fontWeight = FontWeight.Bold,
                        )
                    }
                }
                if (item.year.isNotBlank()) {
                    Text(
                        text = item.year,
                        color = Color(0xEEFFF8FB),
                        fontSize = 12.sp,
                        fontWeight = FontWeight.SemiBold,
                    )
                }
                if (item.genres.isNotEmpty()) {
                    Text(
                        text = "· ${item.genres.take(2).joinToString(" · ")}",
                        color = Color(0xCCFFE4EF),
                        fontSize = 12.sp,
                        maxLines = 1,
                        overflow = TextOverflow.Ellipsis,
                    )
                }
            }

            Text(
                text = item.title,
                color = Color.White,
                fontSize = 26.sp,
                fontWeight = FontWeight.Black,
                maxLines = 2,
                overflow = TextOverflow.Ellipsis,
            )

            Row(horizontalArrangement = Arrangement.spacedBy(10.dp)) {
                Row(
                    modifier = Modifier
                        .clip(CircleShape)
                        .background(palette.accent)
                        .padding(horizontal = 18.dp, vertical = 9.dp),
                    verticalAlignment = Alignment.CenterVertically,
                    horizontalArrangement = Arrangement.spacedBy(6.dp),
                ) {
                    Icon(
                        imageVector = Icons.Rounded.PlayArrow,
                        contentDescription = null,
                        tint = Color.White,
                        modifier = Modifier.size(18.dp),
                    )
                    Text(
                        text = "Watch Now",
                        color = Color.White,
                        fontSize = 13.sp,
                        fontWeight = FontWeight.Bold,
                    )
                }
            }
        }
    }
}

@Composable
private fun MediaRailSection(
    title: String,
    items: List<MediaItem>,
    onOpenMedia: (MediaItem) -> Unit,
) {
    Column(verticalArrangement = Arrangement.spacedBy(12.dp)) {
        SectionHeadingNative(
            title = title,
            modifier = Modifier.padding(horizontal = 16.dp),
        )
        LazyRow(
            contentPadding = PaddingValues(horizontal = 16.dp),
            horizontalArrangement = Arrangement.spacedBy(12.dp),
        ) {
            items(items, key = { "${title}_${it.id}" }) { item ->
                MediaPosterCard(item = item, onClick = { onOpenMedia(item) })
            }
        }
    }
}

@Composable
fun SearchScreen(
    onOpenMedia: (MediaItem) -> Unit,
) {
    val palette = LocalPookiePalette.current
    val scope = rememberCoroutineScope()
    var query by remember { mutableStateOf("") }
    var filterType by remember { mutableStateOf("movie") }
    var results by remember { mutableStateOf<List<MediaItem>>(emptyList()) }
    var loading by remember { mutableStateOf(false) }

    fun runSearch(q: String, t: String) {
        scope.launch {
            loading = true
            results = PookieApi.fetchCatalog(
                type = t,
                id = if (t == "series") "latest_series" else "latest_movies",
                search = q.trim(),
            )
            loading = false
        }
    }

    LaunchedEffect(filterType) {
        runSearch(query, filterType)
    }

    Column(
        modifier = Modifier
            .fillMaxSize()
            .padding(top = 74.dp, start = 16.dp, end = 16.dp),
    ) {
        OutlinedTextField(
            value = query,
            onValueChange = { query = it },
            placeholder = { Text("Search movies or series…", color = palette.inkSubtle) },
            leadingIcon = { Icon(Icons.Rounded.Search, null, tint = palette.accent) },
            singleLine = true,
            shape = CircleShape,
            keyboardOptions = KeyboardOptions(imeAction = ImeAction.Search),
            keyboardActions = KeyboardActions(onSearch = { runSearch(query, filterType) }),
            colors = OutlinedTextFieldDefaults.colors(
                focusedContainerColor = palette.surface,
                unfocusedContainerColor = palette.surface,
                focusedBorderColor = palette.accent,
                unfocusedBorderColor = palette.border,
                focusedTextColor = palette.ink,
                unfocusedTextColor = palette.ink,
            ),
            modifier = Modifier.fillMaxWidth(),
        )

        Spacer(modifier = Modifier.height(12.dp))

        Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
            listOf("movie" to "Movies", "series" to "Series").forEach { (id, label) ->
                val active = filterType == id
                Surface(
                    shape = CircleShape,
                    color = if (active) palette.accent else palette.surface,
                    border = BorderStroke(1.dp, if (active) palette.accent else palette.border),
                    modifier = Modifier.clickable { filterType = id },
                ) {
                    Text(
                        text = label,
                        color = if (active) Color.White else palette.ink,
                        fontSize = 12.sp,
                        fontWeight = FontWeight.Bold,
                        modifier = Modifier.padding(horizontal = 16.dp, vertical = 8.dp),
                    )
                }
            }
        }

        Spacer(modifier = Modifier.height(14.dp))

        if (loading) {
            Box(
                modifier = Modifier.fillMaxSize(),
                contentAlignment = Alignment.Center,
            ) {
                CircularProgressIndicator(color = palette.accent)
            }
        } else {
            LazyVerticalGrid(
                columns = GridCells.Fixed(3),
                contentPadding = PaddingValues(bottom = 110.dp),
                verticalArrangement = Arrangement.spacedBy(14.dp),
                horizontalArrangement = Arrangement.spacedBy(10.dp),
            ) {
                items(results, key = { "s_${it.id}" }) { item ->
                    MediaPosterCard(
                        item = item,
                        onClick = { onOpenMedia(item) },
                        width = 120.dp,
                    )
                }
            }
        }
    }
}

@Composable
fun DetailScreen(
    initialItem: MediaItem,
) {
    val palette = LocalPookiePalette.current
    val context = LocalContext.current
    val scope = rememberCoroutineScope()

    var meta by remember(initialItem.id) { mutableStateOf(initialItem) }
    var streams by remember(initialItem.id) { mutableStateOf<List<StreamOption>>(emptyList()) }
    var loadingStreams by remember(initialItem.id) { mutableStateOf(true) }
    var selectedSeason by remember { mutableIntStateOf(1) }
    var selectedEpisodeId by remember { mutableStateOf<String?>(null) }

    val seasons = remember(meta.videos) {
        meta.videos.map { it.season }.distinct().sorted().ifEmpty { listOf(1) }
    }
    val seasonEpisodes = remember(meta.videos, selectedSeason) {
        meta.videos.filter { it.season == selectedSeason }.sortedBy { it.episode }
    }

    LaunchedEffect(initialItem.id) {
        val fetched = PookieApi.fetchMeta(initialItem.id, initialItem.type)
        if (fetched != null) {
            meta = fetched.copy(
                posterUrl = fetched.posterUrl.ifBlank { initialItem.posterUrl },
                backdropUrl = fetched.backdropUrl.ifBlank { initialItem.backdropUrl },
            )
            if (fetched.videos.isNotEmpty()) {
                val firstSeason = fetched.videos.minOf { it.season }
                selectedSeason = firstSeason
                selectedEpisodeId = fetched.videos
                    .filter { it.season == firstSeason }
                    .minByOrNull { it.episode }
                    ?.id
            }
        }
    }

    LaunchedEffect(initialItem.id, selectedEpisodeId, meta.type) {
        if (meta.type == "series" && selectedEpisodeId == null && meta.videos.isNotEmpty()) return@LaunchedEffect
        loadingStreams = true
        val targetId = if (meta.type == "series" && !selectedEpisodeId.isNullOrBlank()) {
            selectedEpisodeId!!
        } else {
            meta.id
        }
        streams = PookieApi.fetchStreams(targetId, meta.type)
        loadingStreams = false
    }

    fun playStream(stream: StreamOption) {
        val subUrls = ArrayList(stream.subtitles.map { it.url })
        val subLangs = ArrayList(stream.subtitles.map { it.lang })
        val intent = PlayerActivity.createIntent(
            context = context,
            url = stream.url,
            title = meta.title,
            subUrls = subUrls,
            subLangs = subLangs,
        )
        context.startActivity(intent)
    }

    LazyColumn(
        modifier = Modifier.fillMaxSize(),
        contentPadding = PaddingValues(top = 74.dp, start = 16.dp, end = 16.dp, bottom = 110.dp),
        verticalArrangement = Arrangement.spacedBy(18.dp),
    ) {
        item {
            Box(
                modifier = Modifier
                    .fillMaxWidth()
                    .aspectRatio(16f / 10f)
                    .clip(RoundedCornerShape(24.dp))
                    .background(Color(0xFF1A0912))
                    .border(1.5.dp, palette.border, RoundedCornerShape(24.dp)),
            ) {
                AsyncImage(
                    model = meta.backdropUrl.ifBlank { meta.posterUrl },
                    contentDescription = meta.title,
                    contentScale = ContentScale.Crop,
                    modifier = Modifier.fillMaxSize(),
                )
            }
        }

        item {
            Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
                Text(
                    text = meta.title,
                    color = palette.ink,
                    fontSize = 26.sp,
                    fontWeight = FontWeight.Black,
                )
                val chips = buildList {
                    if (meta.year.isNotBlank()) add(meta.year)
                    if (meta.rating > 0.0) add("★ ${String.format("%.1f", meta.rating)}")
                    if (meta.runtime.isNotBlank()) add(meta.runtime)
                    addAll(meta.genres.take(3))
                }
                Text(
                    text = chips.joinToString(" · "),
                    color = palette.inkMuted,
                    fontSize = 12.sp,
                    fontWeight = FontWeight.SemiBold,
                )
                if (meta.overview.isNotBlank()) {
                    Text(
                        text = meta.overview,
                        color = palette.inkMuted,
                        fontSize = 14.sp,
                        lineHeight = 21.sp,
                    )
                }

                val firstStream = streams.firstOrNull()
                if (firstStream != null) {
                    Spacer(modifier = Modifier.height(6.dp))
                    Row(horizontalArrangement = Arrangement.spacedBy(10.dp)) {
                        Button(
                            onClick = { playStream(firstStream) },
                            colors = ButtonDefaults.buttonColors(containerColor = palette.accent),
                            shape = CircleShape,
                        ) {
                            Icon(Icons.Rounded.PlayArrow, null, modifier = Modifier.size(18.dp))
                            Spacer(modifier = Modifier.width(6.dp))
                            Text("Play ${firstStream.qualityBadge}", fontWeight = FontWeight.Bold)
                        }
                        OutlinedButton(
                            onClick = {
                                scope.launch {
                                    AppPreferences.enqueueDownload(context, meta, firstStream)
                                    Toast.makeText(
                                        context,
                                        "Started offline download (${firstStream.qualityBadge})",
                                        Toast.LENGTH_SHORT,
                                    ).show()
                                }
                            },
                            shape = CircleShape,
                            border = BorderStroke(1.dp, palette.border),
                        ) {
                            Icon(
                                Icons.Rounded.Download,
                                null,
                                tint = palette.ink,
                                modifier = Modifier.size(16.dp),
                            )
                            Spacer(modifier = Modifier.width(6.dp))
                            Text("Save", color = palette.ink, fontWeight = FontWeight.Bold)
                        }
                    }
                }
            }
        }

        if (meta.type == "series" && meta.videos.isNotEmpty()) {
            item {
                Column(verticalArrangement = Arrangement.spacedBy(10.dp)) {
                    SectionHeadingNative(title = "Episodes")
                    LazyRow(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                        items(seasons) { s ->
                            val active = s == selectedSeason
                            Surface(
                                shape = CircleShape,
                                color = if (active) palette.accent else palette.surface,
                                border = BorderStroke(1.dp, if (active) palette.accent else palette.border),
                                modifier = Modifier.clickable {
                                    selectedSeason = s
                                    selectedEpisodeId = meta.videos
                                        .filter { it.season == s }
                                        .minByOrNull { it.episode }
                                        ?.id
                                },
                            ) {
                                Text(
                                    text = "Season $s",
                                    color = if (active) Color.White else palette.ink,
                                    fontSize = 12.sp,
                                    fontWeight = FontWeight.Bold,
                                    modifier = Modifier.padding(horizontal = 14.dp, vertical = 7.dp),
                                )
                            }
                        }
                    }
                    LazyRow(horizontalArrangement = Arrangement.spacedBy(10.dp)) {
                        items(seasonEpisodes, key = { it.id }) { ep ->
                            val active = ep.id == selectedEpisodeId
                            Surface(
                                shape = RoundedCornerShape(14.dp),
                                color = if (active) palette.accent else palette.surface,
                                border = BorderStroke(1.dp, if (active) palette.accent else palette.border),
                                modifier = Modifier
                                    .width(156.dp)
                                    .clickable { selectedEpisodeId = ep.id },
                            ) {
                                Column(modifier = Modifier.padding(12.dp)) {
                                    Text(
                                        text = "E${ep.episode}",
                                        color = if (active) Color.White else palette.accent,
                                        fontSize = 11.sp,
                                        fontWeight = FontWeight.Black,
                                    )
                                    Text(
                                        text = ep.title,
                                        color = if (active) Color.White else palette.ink,
                                        fontSize = 13.sp,
                                        fontWeight = FontWeight.Bold,
                                        maxLines = 1,
                                        overflow = TextOverflow.Ellipsis,
                                    )
                                }
                            }
                        }
                    }
                }
            }
        }

        item {
            SectionHeadingNative(title = "Files & Qualities")
        }

        if (loadingStreams) {
            item {
                Box(
                    modifier = Modifier
                        .fillMaxWidth()
                        .padding(24.dp),
                    contentAlignment = Alignment.Center,
                ) {
                    CircularProgressIndicator(color = palette.accent)
                }
            }
        } else if (streams.isEmpty()) {
            item {
                Text(
                    text = "No playable files available right now for this title.",
                    color = palette.inkMuted,
                    fontSize = 13.sp,
                )
            }
        } else {
            items(streams, key = { it.id }) { stream ->
                Surface(
                    shape = RoundedCornerShape(18.dp),
                    color = palette.surface,
                    border = BorderStroke(1.dp, palette.border),
                    modifier = Modifier.fillMaxWidth(),
                ) {
                    Row(
                        modifier = Modifier.padding(14.dp),
                        verticalAlignment = Alignment.CenterVertically,
                        horizontalArrangement = Arrangement.spacedBy(12.dp),
                    ) {
                        Column(modifier = Modifier.weight(1f), verticalArrangement = Arrangement.spacedBy(4.dp)) {
                            Row(
                                horizontalArrangement = Arrangement.spacedBy(6.dp),
                                verticalAlignment = Alignment.CenterVertically,
                            ) {
                                Box(
                                    modifier = Modifier
                                        .clip(RoundedCornerShape(6.dp))
                                        .background(palette.accent)
                                        .padding(horizontal = 7.dp, vertical = 2.dp),
                                ) {
                                    Text(
                                        text = stream.qualityBadge,
                                        color = Color.White,
                                        fontSize = 10.sp,
                                        fontWeight = FontWeight.ExtraBold,
                                    )
                                }
                                stream.formatTags.forEach { tag ->
                                    Box(
                                        modifier = Modifier
                                            .clip(RoundedCornerShape(6.dp))
                                            .background(palette.surfaceMuted)
                                            .padding(horizontal = 6.dp, vertical = 2.dp),
                                    ) {
                                        Text(
                                            text = tag,
                                            color = palette.ink,
                                            fontSize = 10.sp,
                                            fontWeight = FontWeight.Bold,
                                        )
                                    }
                                }
                                val sizeStr = FormatParser.formatBytes(stream.sizeBytes)
                                if (sizeStr.isNotBlank()) {
                                    Text(text = sizeStr, color = palette.inkSubtle, fontSize = 11.sp)
                                }
                            }
                            Text(
                                text = stream.fileName,
                                color = palette.inkMuted,
                                fontSize = 11.sp,
                                maxLines = 2,
                                overflow = TextOverflow.Ellipsis,
                            )
                        }

                        Box(
                            modifier = Modifier
                                .size(38.dp)
                                .clip(CircleShape)
                                .background(palette.accent)
                                .clickable { playStream(stream) },
                            contentAlignment = Alignment.Center,
                        ) {
                            Icon(Icons.Rounded.PlayArrow, "Play", tint = Color.White)
                        }

                        Box(
                            modifier = Modifier
                                .size(38.dp)
                                .clip(CircleShape)
                                .background(palette.surfaceMuted)
                                .border(1.dp, palette.border, CircleShape)
                                .clickable {
                                    scope.launch {
                                        AppPreferences.enqueueDownload(context, meta, stream)
                                        Toast.makeText(
                                            context,
                                            "Downloading ${stream.qualityBadge}",
                                            Toast.LENGTH_SHORT,
                                        ).show()
                                    }
                                },
                            contentAlignment = Alignment.Center,
                        ) {
                            Icon(
                                Icons.Rounded.Download,
                                "Download",
                                tint = palette.ink,
                                modifier = Modifier.size(18.dp),
                            )
                        }
                    }
                }
            }
        }
    }
}

@Composable
fun DownloadsScreen() {
    val palette = LocalPookiePalette.current
    val context = LocalContext.current
    val scope = rememberCoroutineScope()

    var entries by remember { mutableStateOf<List<OfflineDownloadEntry>>(emptyList()) }
    var progressMap by remember { mutableStateOf<Map<Long, AppPreferences.DownloadProgress>>(emptyMap()) }

    LaunchedEffect(Unit) {
        AppPreferences.downloads(context).collect { list ->
            entries = list
        }
    }

    LaunchedEffect(entries) {
        while (entries.isNotEmpty()) {
            val next = mutableMapOf<Long, AppPreferences.DownloadProgress>()
            entries.forEach { e ->
                AppPreferences.queryProgress(context, e.downloadManagerId)?.let { p ->
                    next[e.downloadManagerId] = p
                }
            }
            progressMap = next
            delay(1200)
        }
    }

    LazyColumn(
        modifier = Modifier.fillMaxSize(),
        contentPadding = PaddingValues(top = 74.dp, start = 16.dp, end = 16.dp, bottom = 110.dp),
        verticalArrangement = Arrangement.spacedBy(14.dp),
    ) {
        item { SectionHeadingNative(title = "Offline Downloads") }

        if (entries.isEmpty()) {
            item {
                Surface(
                    shape = RoundedCornerShape(22.dp),
                    color = palette.surface,
                    border = BorderStroke(1.dp, palette.border),
                    modifier = Modifier.fillMaxWidth(),
                ) {
                    Column(
                        modifier = Modifier.padding(28.dp),
                        horizontalAlignment = Alignment.CenterHorizontally,
                    ) {
                        Icon(
                            imageVector = Icons.Rounded.Movie,
                            contentDescription = null,
                            tint = palette.accent,
                            modifier = Modifier.size(34.dp),
                        )
                        Spacer(modifier = Modifier.height(10.dp))
                        Text(
                            text = "No offline files yet",
                            color = palette.ink,
                            fontSize = 16.sp,
                            fontWeight = FontWeight.Bold,
                        )
                        Spacer(modifier = Modifier.height(4.dp))
                        Text(
                            text = "Tap Save on any movie to store a real file on your device and play it anytime in Media3 ExoPlayer — even without internet.",
                            color = palette.inkMuted,
                            fontSize = 12.sp,
                            textAlign = TextAlign.Center,
                        )
                    }
                }
            }
        } else {
            items(entries, key = { it.id }) { entry ->
                val prog = progressMap[entry.downloadManagerId]
                val pct = if (prog != null && prog.bytesTotal > 0L) {
                    (prog.bytesDownloaded.toFloat() / prog.bytesTotal.toFloat()).coerceIn(0f, 1f)
                } else 0f
                val done = prog?.status == DownloadManager.STATUS_SUCCESSFUL
                val playableUri = prog?.localUri?.takeIf(String::isNotBlank) ?: entry.localUri

                Surface(
                    shape = RoundedCornerShape(20.dp),
                    color = palette.surface,
                    border = BorderStroke(1.dp, palette.border),
                    modifier = Modifier.fillMaxWidth(),
                ) {
                    Row(
                        modifier = Modifier.padding(14.dp),
                        verticalAlignment = Alignment.CenterVertically,
                        horizontalArrangement = Arrangement.spacedBy(12.dp),
                    ) {
                        AsyncImage(
                            model = entry.posterUrl,
                            contentDescription = entry.title,
                            contentScale = ContentScale.Crop,
                            modifier = Modifier
                                .width(52.dp)
                                .height(74.dp)
                                .clip(RoundedCornerShape(10.dp))
                                .background(palette.surfaceMuted),
                        )
                        Column(modifier = Modifier.weight(1f), verticalArrangement = Arrangement.spacedBy(5.dp)) {
                            Text(
                                text = entry.title,
                                color = palette.ink,
                                fontSize = 14.sp,
                                fontWeight = FontWeight.Bold,
                                maxLines = 1,
                                overflow = TextOverflow.Ellipsis,
                            )
                            Text(
                                text = when {
                                    done -> "Ready offline · ${entry.qualityBadge}"
                                    prog?.status == DownloadManager.STATUS_FAILED -> "Download failed"
                                    prog != null && prog.bytesTotal > 0 ->
                                        "${(pct * 100).toInt()}% · ${FormatParser.formatBytes(prog.bytesDownloaded)} / ${FormatParser.formatBytes(prog.bytesTotal)}"
                                    else -> "Queued · ${entry.qualityBadge}"
                                },
                                color = if (done) palette.accent else palette.inkMuted,
                                fontSize = 11.sp,
                                fontWeight = FontWeight.SemiBold,
                            )
                            if (!done) {
                                LinearProgressIndicator(
                                    progress = { pct },
                                    color = palette.accent,
                                    trackColor = palette.surfaceMuted,
                                    modifier = Modifier
                                        .fillMaxWidth()
                                        .height(5.dp)
                                        .clip(CircleShape),
                                )
                            }
                        }

                        if (done) {
                            Box(
                                modifier = Modifier
                                    .size(36.dp)
                                    .clip(CircleShape)
                                    .background(palette.accent)
                                    .clickable {
                                        context.startActivity(
                                            PlayerActivity.createIntent(
                                                context = context,
                                                url = playableUri,
                                                title = entry.title,
                                            )
                                        )
                                    },
                                contentAlignment = Alignment.Center,
                            ) {
                                Icon(Icons.Rounded.PlayArrow, "Play offline", tint = Color.White)
                            }
                        }

                        Box(
                            modifier = Modifier
                                .size(34.dp)
                                .clip(CircleShape)
                                .background(palette.surfaceMuted)
                                .clickable {
                                    scope.launch { AppPreferences.removeDownload(context, entry) }
                                },
                            contentAlignment = Alignment.Center,
                        ) {
                            Icon(
                                Icons.Rounded.Delete,
                                "Delete",
                                tint = palette.inkMuted,
                                modifier = Modifier.size(16.dp),
                            )
                        }
                    }
                }
            }
        }
    }
}

@Composable
fun LibraryScreen(
    onOpenDownloads: () -> Unit,
) {
    val palette = LocalPookiePalette.current
    Box(
        modifier = Modifier
            .fillMaxSize()
            .padding(24.dp),
        contentAlignment = Alignment.Center,
    ) {
        Surface(
            shape = RoundedCornerShape(24.dp),
            color = palette.surface,
            border = BorderStroke(1.dp, palette.border),
        ) {
            Column(
                modifier = Modifier.padding(24.dp),
                horizontalAlignment = Alignment.CenterHorizontally,
                verticalArrangement = Arrangement.spacedBy(10.dp),
            ) {
                Icon(Icons.Rounded.Bookmark, null, tint = palette.accent, modifier = Modifier.size(32.dp))
                Text("Watchlist & Library", color = palette.ink, fontSize = 18.sp, fontWeight = FontWeight.Black)
                Text(
                    text = "Synced Watchlist and Watch Together rooms are next up in Milestone 2. Your real offline files are ready right now in Downloads.",
                    color = palette.inkMuted,
                    fontSize = 13.sp,
                    textAlign = TextAlign.Center,
                )
                Button(
                    onClick = onOpenDownloads,
                    colors = ButtonDefaults.buttonColors(containerColor = palette.accent),
                    shape = CircleShape,
                ) {
                    Text("Open Downloads", fontWeight = FontWeight.Bold)
                }
            }
        }
    }
}

@Composable
fun ProfileScreen(
    isDark: Boolean,
    onToggleTheme: () -> Unit,
) {
    val palette = LocalPookiePalette.current
    val context = LocalContext.current

    LazyColumn(
        modifier = Modifier.fillMaxSize(),
        contentPadding = PaddingValues(top = 74.dp, start = 16.dp, end = 16.dp, bottom = 110.dp),
        verticalArrangement = Arrangement.spacedBy(14.dp),
    ) {
        item {
            Surface(
                shape = RoundedCornerShape(24.dp),
                color = palette.surface,
                border = BorderStroke(1.dp, palette.border),
                modifier = Modifier.fillMaxWidth(),
            ) {
                Column(
                    modifier = Modifier.padding(22.dp),
                    horizontalAlignment = Alignment.CenterHorizontally,
                    verticalArrangement = Arrangement.spacedBy(10.dp),
                ) {
                    PookieMWordmark(fontSize = 36.sp, isFooter = true)
                    Text(
                        text = "Native Kotlin + Jetpack Compose + Media3 ExoPlayer",
                        color = palette.inkMuted,
                        fontSize = 12.sp,
                    )
                    Text(
                        text = "Version ${BuildConfig.VERSION_NAME}",
                        color = palette.accent,
                        fontSize = 11.sp,
                        fontWeight = FontWeight.Bold,
                    )
                }
            }
        }

        item {
            Surface(
                shape = RoundedCornerShape(20.dp),
                color = palette.surface,
                border = BorderStroke(1.dp, palette.border),
                modifier = Modifier.fillMaxWidth(),
            ) {
                Row(
                    modifier = Modifier
                        .fillMaxWidth()
                        .padding(16.dp),
                    verticalAlignment = Alignment.CenterVertically,
                    horizontalArrangement = Arrangement.SpaceBetween,
                ) {
                    Column {
                        Text(
                            text = if (isDark) "Berry Dark Theme" else "Fade Light Theme",
                            color = palette.ink,
                            fontSize = 15.sp,
                            fontWeight = FontWeight.Bold,
                        )
                        Text(
                            text = "Switch between light Fade and dark Berry",
                            color = palette.inkMuted,
                            fontSize = 12.sp,
                        )
                    }
                    ThemeTogglePill(isDark = isDark, onToggle = onToggleTheme)
                }
            }
        }

        item {
            val links = listOf(
                "DMCA & Content Notice" to "${PookieApi.BASE_URL}/dmca",
                "Support & Help" to "${PookieApi.BASE_URL}/support",
                "Privacy Policy" to "${PookieApi.BASE_URL}/privacy",
                "Terms of Use" to "${PookieApi.BASE_URL}/terms",
            )
            Surface(
                shape = RoundedCornerShape(20.dp),
                color = palette.surface,
                border = BorderStroke(1.dp, palette.border),
                modifier = Modifier.fillMaxWidth(),
            ) {
                Column {
                    links.forEachIndexed { idx, (label, url) ->
                        Row(
                            modifier = Modifier
                                .fillMaxWidth()
                                .clickable {
                                    context.startActivity(Intent(Intent.ACTION_VIEW, Uri.parse(url)))
                                }
                                .padding(horizontal = 16.dp, vertical = 14.dp),
                            verticalAlignment = Alignment.CenterVertically,
                            horizontalArrangement = Arrangement.SpaceBetween,
                        ) {
                            Text(text = label, color = palette.ink, fontSize = 14.sp, fontWeight = FontWeight.SemiBold)
                            Icon(Icons.Rounded.OpenInNew, null, tint = palette.inkSubtle, modifier = Modifier.size(16.dp))
                        }
                        if (idx < links.lastIndex) {
                            Box(
                                modifier = Modifier
                                    .fillMaxWidth()
                                    .padding(horizontal = 16.dp)
                                    .height(1.dp)
                                    .background(palette.border),
                            )
                        }
                    }
                }
            }
        }
    }
}
