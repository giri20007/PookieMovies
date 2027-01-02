package com.pookiemovies.nativeapp.ui.screens

import android.app.DownloadManager
import android.content.Intent
import android.net.Uri
import android.widget.Toast
import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.ExperimentalFoundationApi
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
import androidx.compose.foundation.lazy.rememberLazyListState
import androidx.compose.runtime.derivedStateOf
import com.pookiemovies.nativeapp.ui.components.NativeTravelingButterfly
import androidx.compose.foundation.pager.HorizontalPager
import androidx.compose.foundation.pager.rememberPagerState
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.KeyboardActions
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.rounded.Bookmark
import androidx.compose.material.icons.rounded.BookmarkBorder
import androidx.compose.material.icons.rounded.Delete
import androidx.compose.material.icons.rounded.Download
import androidx.compose.material.icons.rounded.Movie
import androidx.compose.material.icons.rounded.OpenInNew
import androidx.compose.material.icons.rounded.Person
import androidx.compose.material.icons.rounded.PlayArrow
import androidx.compose.material.icons.rounded.Search
import androidx.compose.material.icons.rounded.Share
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
import androidx.compose.runtime.collectAsState
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.draw.shadow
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
import com.pookiemovies.nativeapp.data.DetailExtras
import com.pookiemovies.nativeapp.data.FormatParser
import com.pookiemovies.nativeapp.data.HomeSections
import com.pookiemovies.nativeapp.data.MediaItem
import com.pookiemovies.nativeapp.data.OfflineDownloadEntry
import com.pookiemovies.nativeapp.data.PookieApi
import com.pookiemovies.nativeapp.data.StreamOption
import com.pookiemovies.nativeapp.ui.components.ExploreMoodsStrip
import com.pookiemovies.nativeapp.ui.components.GenreTilesStrip
import com.pookiemovies.nativeapp.ui.components.MediaPosterCard
import com.pookiemovies.nativeapp.ui.components.PookieMWordmark
import com.pookiemovies.nativeapp.ui.components.SectionHeadingNative
import com.pookiemovies.nativeapp.ui.components.ThemeTogglePill
import com.pookiemovies.nativeapp.ui.components.Top10PosterCard
import com.pookiemovies.nativeapp.ui.player.PlayerActivity
import com.pookiemovies.nativeapp.ui.theme.DisplayFont
import com.pookiemovies.nativeapp.ui.theme.LocalPookiePalette
import com.pookiemovies.nativeapp.ui.theme.MonoFont
import com.pookiemovies.nativeapp.ui.theme.SansFont
import kotlinx.coroutines.delay
import kotlinx.coroutines.launch

@OptIn(ExperimentalFoundationApi::class)
@Composable
fun HomeScreen(
    sections: HomeSections?,
    loading: Boolean,
    errorOffline: Boolean,
    onRetry: () -> Unit,
    onOpenDownloads: () -> Unit,
    onSelectGenre: (String) -> Unit,
    onOpenMedia: (MediaItem) -> Unit,
) {
    val palette = LocalPookiePalette.current
    val context = LocalContext.current
    val scope = rememberCoroutineScope()
    val watchlist by AppPreferences.watchlist(context).collectAsState(initial = emptyList())
    val continueList by AppPreferences.continueWatching(context).collectAsState(initial = emptyList())
    val homeListState = rememberLazyListState()
    var browseMode by remember { mutableStateOf("movie") }
    var browsePage by remember { mutableIntStateOf(1) }
    var browseItems by remember { mutableStateOf<List<MediaItem>>(emptyList()) }

    LaunchedEffect(browseMode, browsePage) {
        browseItems = PookieApi.fetchCatalog(
            type = browseMode,
            id = if (browseMode == "series") "latest_series" else "latest_movies",
            skip = (browsePage - 1) * 15,
        ).take(12)
    }

    val scrollProgress by remember {
        derivedStateOf {
            val totalItems = homeListState.layoutInfo.totalItemsCount.coerceAtLeast(1)
            val idx = homeListState.firstVisibleItemIndex
            val off = homeListState.firstVisibleItemScrollOffset / 900f
            ((idx + off) / (totalItems.toFloat() * 0.85f)).coerceIn(0f, 1f)
        }
    }

    if (loading && sections == null) {
        Box(modifier = Modifier.fillMaxSize(), contentAlignment = Alignment.Center) {
            Column(horizontalAlignment = Alignment.CenterHorizontally) {
                PookieMWordmark(fontSize = 44.sp)
                Spacer(modifier = Modifier.height(18.dp))
                CircularProgressIndicator(color = Color.White, strokeWidth = 3.dp)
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
                border = BorderStroke(2.dp, palette.cardBorder),
            ) {
                Column(
                    modifier = Modifier.padding(24.dp),
                    horizontalAlignment = Alignment.CenterHorizontally,
                ) {
                    Icon(Icons.Rounded.WifiOff, null, tint = palette.accent, modifier = Modifier.size(38.dp))
                    Spacer(modifier = Modifier.height(12.dp))
                    Text("YOU'RE OFFLINE", fontFamily = DisplayFont, color = palette.ink, fontSize = 24.sp)
                    Spacer(modifier = Modifier.height(6.dp))
                    Text(
                        text = "Open your downloaded movies right away, or retry once you're back online.",
                        fontFamily = SansFont,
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
                            Text("Offline Library", fontFamily = SansFont, fontWeight = FontWeight.Bold)
                        }
                        OutlinedButton(
                            onClick = onRetry,
                            shape = CircleShape,
                            border = BorderStroke(1.5.dp, palette.border),
                        ) {
                            Text("Retry", fontFamily = SansFont, color = palette.ink, fontWeight = FontWeight.Bold)
                        }
                    }
                }
            }
        }
        return
    }

    val data = sections ?: return
    val heroList = data.hero.take(6)
    val pagerState = rememberPagerState(pageCount = { heroList.size.coerceAtLeast(1) })

    LaunchedEffect(heroList.size) {
        if (heroList.size > 1) {
            while (true) {
                delay(7000)
                val next = (pagerState.currentPage + 1) % heroList.size
                pagerState.animateScrollToPage(next)
            }
        }
    }

    Box(modifier = Modifier.fillMaxSize()) {
        LazyColumn(
            state = homeListState,
            modifier = Modifier.fillMaxSize(),
            contentPadding = PaddingValues(top = 72.dp, bottom = 112.dp),
            verticalArrangement = Arrangement.spacedBy(26.dp),
        ) {
        item {
            Column(
                modifier = Modifier
                    .fillMaxWidth()
                    .padding(horizontal = 16.dp),
                horizontalAlignment = Alignment.CenterHorizontally,
            ) {
                PookieMWordmark(fontSize = 44.sp)
                Spacer(modifier = Modifier.height(14.dp))

                if (heroList.isNotEmpty()) {
                    HorizontalPager(
                        state = pagerState,
                        modifier = Modifier.fillMaxWidth(),
                        pageSpacing = 12.dp,
                    ) { page ->
                        val item = heroList[page]
                        val saved = watchlist.any { it.id == item.id }
                        HeroCarouselCard(
                            item = item,
                            isSaved = saved,
                            onWatch = { onOpenMedia(item) },
                            onToggleSave = {
                                scope.launch {
                                    val nowSaved = AppPreferences.toggleWatchlist(context, item)
                                    Toast.makeText(
                                        context,
                                        if (nowSaved) "Saved to Library" else "Removed from Library",
                                        Toast.LENGTH_SHORT,
                                    ).show()
                                }
                            },
                        )
                    }

                    Spacer(modifier = Modifier.height(10.dp))

                    // Sleek animated pagination bars
                    Row(horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                        repeat(heroList.size) { idx ->
                            val active = idx == pagerState.currentPage
                            Box(
                                modifier = Modifier
                                    .width(if (active) 22.dp else 7.dp)
                                    .height(5.dp)
                                    .clip(CircleShape)
                                    .background(
                                        if (active) palette.accent else palette.ink.copy(alpha = 0.25f)
                                    ),
                            )
                        }
                    }
                }
            }
        }

        if (continueList.isNotEmpty()) {
            item {
                Column(verticalArrangement = Arrangement.spacedBy(12.dp)) {
                    SectionHeadingNative(
                        title = "Continue Watching",
                        modifier = Modifier.padding(horizontal = 16.dp),
                    )
                    val cwState = rememberLazyListState()
                    LazyRow(
                        state = cwState,
                        contentPadding = PaddingValues(horizontal = 16.dp),
                        horizontalArrangement = Arrangement.spacedBy(12.dp),
                    ) {
                        items(continueList, key = { "cw_${it.mediaId}" }) { cw ->
                            val pct = if (cw.durationMs > 0L) (cw.positionMs.toFloat() / cw.durationMs).coerceIn(0.05f, 1f) else 0.15f
                            Box(
                                modifier = Modifier
                                    .width(214.dp)
                                    .aspectRatio(16f / 9f)
                                    .clip(RoundedCornerShape(18.dp))
                                    .background(Color(0xFF1B0A12))
                                    .border(2.dp, palette.cardBorder, RoundedCornerShape(18.dp))
                                    .clickable {
                                        context.startActivity(
                                            PlayerActivity.createIntent(
                                                context = context,
                                                url = cw.streamUrl,
                                                title = cw.title,
                                                mediaId = cw.mediaId,
                                                mediaType = cw.type,
                                                posterUrl = cw.posterUrl,
                                                backdropUrl = cw.backdropUrl,
                                                startMs = cw.positionMs,
                                            )
                                        )
                                    },
                            ) {
                                AsyncImage(
                                    model = cw.backdropUrl.ifBlank { cw.posterUrl },
                                    contentDescription = cw.title,
                                    contentScale = ContentScale.Crop,
                                    modifier = Modifier.fillMaxSize(),
                                )
                                Box(
                                    modifier = Modifier
                                        .fillMaxSize()
                                        .background(Brush.verticalGradient(listOf(Color.Transparent, Color(0xD81B0A12)))),
                                )
                                Column(
                                    modifier = Modifier
                                        .align(Alignment.BottomStart)
                                        .fillMaxWidth()
                                        .padding(10.dp),
                                    verticalArrangement = Arrangement.spacedBy(5.dp),
                                ) {
                                    Text(
                                        text = cw.title,
                                        fontFamily = SansFont,
                                        fontSize = 12.5.sp,
                                        fontWeight = FontWeight.Bold,
                                        color = Color.White,
                                        maxLines = 1,
                                        overflow = TextOverflow.Ellipsis,
                                    )
                                    LinearProgressIndicator(
                                        progress = { pct },
                                        color = palette.accent,
                                        trackColor = Color(0x55FFFFFF),
                                        modifier = Modifier.fillMaxWidth().height(4.dp).clip(CircleShape),
                                    )
                                }
                            }
                        }
                    }
                }
            }
        }

        if (data.top10.isNotEmpty()) {
            item {
                Column(verticalArrangement = Arrangement.spacedBy(12.dp)) {
                    SectionHeadingNative(
                        title = "Top 10 Movies Today",
                        showArrow = true,
                        modifier = Modifier.padding(horizontal = 16.dp),
                    )
                    val top10State = rememberLazyListState()
                    LazyRow(
                        state = top10State,
                        contentPadding = PaddingValues(horizontal = 16.dp),
                        horizontalArrangement = Arrangement.spacedBy(12.dp),
                    ) {
                        itemsIndexed(
                            data.top10,
                            key = { _, m -> "t10_${m.id}" },
                            contentType = { _, _ -> "top10" },
                        ) { idx, movie ->
                            Top10PosterCard(item = movie, rank = idx + 1, onClick = { onOpenMedia(movie) })
                        }
                    }
                }
            }
        }

        if (data.trending.isNotEmpty()) {
            item { MediaRailSection("Trending Now", data.trending, onOpenMedia) }
        }

        if (data.genrePool.isNotEmpty()) {
            item { GenreTilesStrip(pool = data.genrePool, onSelectGenre = onSelectGenre) }
            item { ExploreMoodsStrip(pool = data.genrePool, onSelectMood = onSelectGenre) }
        }

        if (data.newMovies.isNotEmpty()) {
            item { MediaRailSection("New Movies", data.newMovies, onOpenMedia) }
        }

        if (data.newSeries.isNotEmpty()) {
            item { MediaRailSection("Series", data.newSeries, onOpenMedia) }
        }

        if (browseItems.isNotEmpty()) {
            item {
                Column(
                    modifier = Modifier.padding(horizontal = 16.dp),
                    verticalArrangement = Arrangement.spacedBy(12.dp),
                ) {
                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        horizontalArrangement = Arrangement.SpaceBetween,
                        verticalAlignment = Alignment.CenterVertically,
                    ) {
                        Text("Browse All", fontFamily = DisplayFont, fontSize = 22.sp, color = palette.ink)
                        Row(
                            modifier = Modifier
                                .clip(CircleShape)
                                .background(palette.capsuleBg)
                                .padding(3.dp),
                            horizontalArrangement = Arrangement.spacedBy(4.dp),
                        ) {
                            listOf("movie" to "Movies", "series" to "Series").forEach { (id, label) ->
                                val active = browseMode == id
                                Box(
                                    modifier = Modifier
                                        .clip(CircleShape)
                                        .background(if (active) palette.accent else Color.Transparent)
                                        .clickable {
                                            browseMode = id
                                            browsePage = 1
                                        }
                                        .padding(horizontal = 12.dp, vertical = 5.dp),
                                ) {
                                    Text(label, fontFamily = MonoFont, fontSize = 10.sp, fontWeight = FontWeight.Bold, color = Color.White)
                                }
                            }
                        }
                    }

                    browseItems.chunked(3).forEach { rowItems ->
                        Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(10.dp)) {
                            rowItems.forEach { m ->
                                Box(modifier = Modifier.weight(1f)) {
                                    MediaPosterCard(item = m, onClick = { onOpenMedia(m) }, width = 120.dp)
                                }
                            }
                            repeat(3 - rowItems.size) { Spacer(modifier = Modifier.weight(1f)) }
                        }
                    }

                    Row(
                        modifier = Modifier.fillMaxWidth().padding(top = 6.dp),
                        horizontalArrangement = Arrangement.Center,
                        verticalAlignment = Alignment.CenterVertically,
                    ) {
                        OutlinedButton(
                            enabled = browsePage > 1,
                            onClick = { browsePage = (browsePage - 1).coerceAtLeast(1) },
                            shape = CircleShape,
                            border = BorderStroke(1.dp, palette.border),
                        ) {
                            Text("Prev", fontFamily = MonoFont, fontSize = 11.sp, color = palette.ink)
                        }
                        Text("  Page $browsePage  ", fontFamily = MonoFont, fontSize = 12.sp, fontWeight = FontWeight.Bold, color = palette.ink)
                        OutlinedButton(
                            onClick = { browsePage = (browsePage + 1).coerceAtMost(20) },
                            shape = CircleShape,
                            border = BorderStroke(1.dp, palette.border),
                        ) {
                            Text("Next", fontFamily = MonoFont, fontSize = 11.sp, color = palette.ink)
                        }
                    }
                }
            }
        }

        item {
            Column(
                modifier = Modifier
                    .fillMaxWidth()
                    .padding(top = 12.dp, start = 20.dp, end = 20.dp),
                horizontalAlignment = Alignment.CenterHorizontally,
            ) {
                PookieMWordmark(fontSize = 50.sp, isFooter = true)
                Spacer(modifier = Modifier.height(6.dp))
                Text(
                    text = "Watch together, download offline, zero ads.",
                    fontFamily = SansFont,
                    color = palette.inkMuted,
                    fontSize = 12.sp,
                )
                Spacer(modifier = Modifier.height(10.dp))
                Row(horizontalArrangement = Arrangement.spacedBy(12.dp)) {
                    listOf(
                        "DMCA" to "${PookieApi.BASE_URL}/dmca",
                        "Support" to "${PookieApi.BASE_URL}/support",
                        "Privacy" to "${PookieApi.BASE_URL}/privacy",
                        "Terms" to "${PookieApi.BASE_URL}/terms",
                    ).forEach { (label, url) ->
                        Text(
                            text = label,
                            fontFamily = SansFont,
                            fontSize = 12.sp,
                            fontWeight = FontWeight.SemiBold,
                            color = palette.inkMuted,
                            modifier = Modifier.clickable {
                                context.startActivity(Intent(Intent.ACTION_VIEW, Uri.parse(url)))
                            },
                        )
                    }
                }
            }
        }
        }

        // Exact native 3D hinged-wing PookieM Rose butterfly following scroll
        NativeTravelingButterfly(
            scrollProgress = scrollProgress,
            isScrolling = homeListState.isScrollInProgress,
        )
    }
}

@Composable
private fun HeroCarouselCard(
    item: MediaItem,
    isSaved: Boolean,
    onWatch: () -> Unit,
    onToggleSave: () -> Unit,
) {
    val palette = LocalPookiePalette.current
    var logoLoaded by remember(item.logoUrl) { mutableStateOf(false) }

    Box(
        modifier = Modifier
            .fillMaxWidth()
            .aspectRatio(3f / 3.8f)
            .shadow(16.dp, RoundedCornerShape(28.dp), ambientColor = Color.Black.copy(alpha = 0.45f))
            .clip(RoundedCornerShape(28.dp))
            .background(Color(0xFF1B0A12))
            .border(2.dp, palette.cardBorder, RoundedCornerShape(28.dp))
            .clickable { onWatch() },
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
                        0.40f to Color(0x4D1B0A12),
                        0.72f to Color(0xC81B0A12),
                        1.0f to Color(0xF51B0A12),
                    )
                ),
        )

        // Top-right rating pill
        if (item.rating > 0.0) {
            Row(
                modifier = Modifier
                    .align(Alignment.TopEnd)
                    .padding(14.dp)
                    .clip(CircleShape)
                    .background(Color(0xCC1B0A12))
                    .border(1.dp, Color(0x33FFFFFF), CircleShape)
                    .padding(horizontal = 10.dp, vertical = 4.dp),
                verticalAlignment = Alignment.CenterVertically,
                horizontalArrangement = Arrangement.spacedBy(4.dp),
            ) {
                Icon(Icons.Rounded.Star, null, tint = Color(0xFFFFD166), modifier = Modifier.size(12.dp))
                Text(
                    text = String.format("%.1f", item.rating),
                    fontFamily = MonoFont,
                    color = Color.White,
                    fontSize = 11.sp,
                    fontWeight = FontWeight.Bold,
                )
            }
        }

        Column(
            modifier = Modifier
                .align(Alignment.BottomCenter)
                .fillMaxWidth()
                .padding(horizontal = 20.dp, vertical = 22.dp),
            horizontalAlignment = Alignment.CenterHorizontally,
            verticalArrangement = Arrangement.spacedBy(8.dp),
        ) {
            if (item.logoUrl.isNotBlank()) {
                AsyncImage(
                    model = item.logoUrl,
                    contentDescription = item.title,
                    contentScale = ContentScale.Fit,
                    onSuccess = { logoLoaded = true },
                    modifier = Modifier
                        .height(if (logoLoaded) 64.dp else 4.dp)
                        .fillMaxWidth(0.78f),
                )
            }
            if (!logoLoaded) {
                Text(
                    text = item.title.uppercase(),
                    fontFamily = DisplayFont,
                    color = Color.White,
                    fontSize = 34.sp,
                    lineHeight = 36.sp,
                    textAlign = TextAlign.Center,
                    maxLines = 2,
                    overflow = TextOverflow.Ellipsis,
                )
            }

            val metaLine = buildList {
                addAll(item.genres.take(2))
                if (item.year.isNotBlank()) add(item.year)
            }.joinToString(" • ")
            if (metaLine.isNotBlank()) {
                Text(
                    text = metaLine,
                    fontFamily = MonoFont,
                    color = Color(0xDDFFE4EF),
                    fontSize = 11.sp,
                    fontWeight = FontWeight.Medium,
                    textAlign = TextAlign.Center,
                )
            }

            if (item.overview.isNotBlank()) {
                Text(
                    text = item.overview,
                    fontFamily = SansFont,
                    color = Color(0xCCFFFAFC),
                    fontSize = 12.5.sp,
                    lineHeight = 17.sp,
                    textAlign = TextAlign.Center,
                    maxLines = 2,
                    overflow = TextOverflow.Ellipsis,
                )
            }

            Spacer(modifier = Modifier.height(4.dp))

            Row(
                horizontalArrangement = Arrangement.spacedBy(10.dp),
                verticalAlignment = Alignment.CenterVertically,
            ) {
                Row(
                    modifier = Modifier
                        .clip(CircleShape)
                        .background(palette.accent)
                        .border(1.5.dp, Color(0xFF1B0A12), CircleShape)
                        .clickable { onWatch() }
                        .padding(horizontal = 24.dp, vertical = 11.dp),
                    verticalAlignment = Alignment.CenterVertically,
                    horizontalArrangement = Arrangement.spacedBy(6.dp),
                ) {
                    Icon(Icons.Rounded.PlayArrow, null, tint = Color.White, modifier = Modifier.size(19.dp))
                    Text("Play Now", fontFamily = SansFont, color = Color.White, fontSize = 13.sp, fontWeight = FontWeight.Bold)
                }

                Box(
                    modifier = Modifier
                        .size(42.dp)
                        .clip(CircleShape)
                        .background(if (isSaved) Color(0xFFFF4D7C) else Color(0x44FFFFFF))
                        .border(1.2.dp, Color(0x55FFFFFF), CircleShape)
                        .clickable { onToggleSave() },
                    contentAlignment = Alignment.Center,
                ) {
                    Icon(
                        imageVector = if (isSaved) Icons.Rounded.Bookmark else Icons.Rounded.BookmarkBorder,
                        contentDescription = "Save to Library",
                        tint = Color.White,
                        modifier = Modifier.size(20.dp),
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
            showArrow = true,
            modifier = Modifier.padding(horizontal = 16.dp),
        )
        val railState = rememberLazyListState()
        LazyRow(
            state = railState,
            contentPadding = PaddingValues(horizontal = 16.dp),
            horizontalArrangement = Arrangement.spacedBy(13.dp),
        ) {
            items(
                items,
                key = { "${title}_${it.id}" },
                contentType = { "poster" },
            ) { item ->
                MediaPosterCard(item = item, onClick = { onOpenMedia(item) })
            }
        }
    }
}

@Composable
fun SearchScreen(
    initialGenre: String = "",
    onClearGenre: () -> Unit = {},
    onOpenMedia: (MediaItem) -> Unit,
) {
    val palette = LocalPookiePalette.current
    val scope = rememberCoroutineScope()
    var query by remember { mutableStateOf("") }
    var filterType by remember { mutableStateOf("movie") }
    var activeGenre by remember(initialGenre) { mutableStateOf(initialGenre) }
    var results by remember { mutableStateOf<List<MediaItem>>(emptyList()) }
    var loading by remember { mutableStateOf(false) }

    fun runSearch(q: String, t: String, g: String) {
        scope.launch {
            loading = true
            results = PookieApi.fetchCatalog(
                type = t,
                id = if (t == "series") "latest_series" else "latest_movies",
                search = q.trim(),
                genre = g,
            )
            loading = false
        }
    }

    LaunchedEffect(filterType, activeGenre) {
        runSearch(query, filterType, activeGenre)
    }

    Column(
        modifier = Modifier
            .fillMaxSize()
            .padding(top = 74.dp, start = 16.dp, end = 16.dp),
    ) {
        OutlinedTextField(
            value = query,
            onValueChange = { query = it },
            placeholder = { Text("Search movies or series…", fontFamily = SansFont, color = palette.inkSubtle) },
            leadingIcon = { Icon(Icons.Rounded.Search, null, tint = palette.accent) },
            singleLine = true,
            shape = CircleShape,
            keyboardOptions = KeyboardOptions(imeAction = ImeAction.Search),
            keyboardActions = KeyboardActions(
                onSearch = {
                    activeGenre = ""
                    onClearGenre()
                    runSearch(query, filterType, "")
                }
            ),
            colors = OutlinedTextFieldDefaults.colors(
                focusedContainerColor = palette.surface,
                unfocusedContainerColor = palette.surface,
                focusedBorderColor = palette.accent,
                unfocusedBorderColor = palette.cardBorder,
                focusedTextColor = palette.ink,
                unfocusedTextColor = palette.ink,
            ),
            modifier = Modifier.fillMaxWidth(),
        )

        Spacer(modifier = Modifier.height(12.dp))

        Row(
            horizontalArrangement = Arrangement.spacedBy(8.dp),
            verticalAlignment = Alignment.CenterVertically,
        ) {
            listOf("movie" to "Movies", "series" to "Series").forEach { (id, label) ->
                val active = filterType == id
                Surface(
                    shape = CircleShape,
                    color = if (active) palette.accent else palette.surface,
                    border = BorderStroke(1.5.dp, if (active) Color(0xFF1B0A12) else palette.border),
                    modifier = Modifier.clickable { filterType = id },
                ) {
                    Text(
                        text = label,
                        fontFamily = SansFont,
                        color = if (active) Color.White else palette.ink,
                        fontSize = 12.sp,
                        fontWeight = FontWeight.Bold,
                        modifier = Modifier.padding(horizontal = 16.dp, vertical = 8.dp),
                    )
                }
            }
            if (activeGenre.isNotBlank()) {
                Surface(
                    shape = CircleShape,
                    color = palette.surfaceMuted,
                    border = BorderStroke(1.5.dp, palette.accent),
                    modifier = Modifier.clickable {
                        activeGenre = ""
                        onClearGenre()
                    },
                ) {
                    Text(
                        text = "$activeGenre ×",
                        fontFamily = MonoFont,
                        color = palette.accent,
                        fontSize = 11.sp,
                        fontWeight = FontWeight.Bold,
                        modifier = Modifier.padding(horizontal = 12.dp, vertical = 7.dp),
                    )
                }
            }
        }

        Spacer(modifier = Modifier.height(14.dp))

        if (loading) {
            Box(modifier = Modifier.fillMaxSize(), contentAlignment = Alignment.Center) {
                CircularProgressIndicator(color = palette.accent)
            }
        } else {
            LazyVerticalGrid(
                columns = GridCells.Fixed(3),
                contentPadding = PaddingValues(bottom = 112.dp),
                verticalArrangement = Arrangement.spacedBy(14.dp),
                horizontalArrangement = Arrangement.spacedBy(10.dp),
            ) {
                items(results, key = { "s_${it.id}" }) { item ->
                    MediaPosterCard(item = item, onClick = { onOpenMedia(item) }, width = 112.dp)
                }
            }
        }
    }
}

@Composable
fun DetailScreen(
    initialItem: MediaItem,
    onBack: () -> Unit,
    onOpenMedia: (MediaItem) -> Unit = {},
) {
    val palette = LocalPookiePalette.current
    val context = LocalContext.current
    val scope = rememberCoroutineScope()
    val watchlist by AppPreferences.watchlist(context).collectAsState(initial = emptyList())
    val continueList by AppPreferences.continueWatching(context).collectAsState(initial = emptyList())
    val savedProgress = continueList.firstOrNull { it.mediaId == initialItem.id }

    var meta by remember(initialItem.id) { mutableStateOf(initialItem) }
    var extras by remember(initialItem.id) { mutableStateOf(DetailExtras()) }
    var related by remember(initialItem.id) { mutableStateOf<List<MediaItem>>(emptyList()) }
    var streams by remember(initialItem.id) { mutableStateOf<List<StreamOption>>(emptyList()) }
    var loadingStreams by remember(initialItem.id) { mutableStateOf(true) }
    var selectedSeason by remember { mutableIntStateOf(1) }
    var selectedEpisodeId by remember { mutableStateOf<String?>(null) }
    var backdropIdx by remember { mutableIntStateOf(0) }
    var logoLoaded by remember(meta.logoUrl, extras.logoUrl) { mutableStateOf(false) }

    val isSaved = watchlist.any { it.id == meta.id }
    val backdropList = remember(meta.backdropUrl, meta.posterUrl, extras.backdrops) {
        buildList {
            if (meta.backdropUrl.isNotBlank()) add(meta.backdropUrl)
            extras.backdrops.forEach { if (it !in this) add(it) }
            if (isEmpty() && meta.posterUrl.isNotBlank()) add(meta.posterUrl)
        }.take(8)
    }

    LaunchedEffect(backdropList.size) {
        if (backdropList.size > 1) {
            while (true) {
                delay(5000)
                backdropIdx = (backdropIdx + 1) % backdropList.size
            }
        }
    }

    LaunchedEffect(initialItem.id) {
        val fetched = PookieApi.fetchMeta(initialItem.id, initialItem.type)
        val merged = if (fetched != null) {
            fetched.copy(
                posterUrl = fetched.posterUrl.ifBlank { initialItem.posterUrl },
                backdropUrl = fetched.backdropUrl.ifBlank { initialItem.backdropUrl },
                logoUrl = fetched.logoUrl.ifBlank { initialItem.logoUrl },
            )
        } else initialItem
        meta = merged
        if (merged.videos.isNotEmpty()) {
            val firstSeason = merged.videos.minOf { it.season }
            selectedSeason = firstSeason
            selectedEpisodeId = merged.videos
                .filter { it.season == firstSeason }
                .minByOrNull { it.episode }
                ?.id
        }
        extras = PookieApi.fetchDetailExtras(merged)
        val firstGenre = merged.genres.firstOrNull().orEmpty()
        if (firstGenre.isNotBlank()) {
            related = PookieApi.fetchCatalog(type = merged.type, genre = firstGenre)
                .filterNot { it.id == merged.id }
                .take(12)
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
        val intent = PlayerActivity.createIntent(
            context = context,
            url = stream.url,
            title = meta.title,
            subUrls = ArrayList(stream.subtitles.map { it.url }),
            subLangs = ArrayList(stream.subtitles.map { it.lang }),
            mediaId = meta.id,
            mediaType = meta.type,
            posterUrl = meta.posterUrl,
            backdropUrl = meta.backdropUrl,
            startMs = savedProgress?.positionMs ?: 0L,
        )
        context.startActivity(intent)
    }

    val seasons = remember(meta.videos) {
        meta.videos.map { it.season }.distinct().sorted().ifEmpty { listOf(1) }
    }
    val seasonEpisodes = remember(meta.videos, selectedSeason) {
        meta.videos.filter { it.season == selectedSeason }.sortedBy { it.episode }
    }
    val activeLogo = extras.logoUrl.ifBlank { meta.logoUrl }

    LazyColumn(
        modifier = Modifier.fillMaxSize(),
        contentPadding = PaddingValues(top = 72.dp, start = 16.dp, end = 16.dp, bottom = 112.dp),
        verticalArrangement = Arrangement.spacedBy(20.dp),
    ) {
        item {
            Column(horizontalAlignment = Alignment.CenterHorizontally) {
                PookieMWordmark(fontSize = 36.sp)
                Spacer(modifier = Modifier.height(12.dp))

                // Framed Cinematic Hero with cycling backdrops, logo, save/share, play CTA
                Box(
                    modifier = Modifier
                        .fillMaxWidth()
                        .aspectRatio(3f / 3.9f)
                        .shadow(16.dp, RoundedCornerShape(28.dp), ambientColor = Color.Black.copy(alpha = 0.5f))
                        .clip(RoundedCornerShape(28.dp))
                        .background(Color(0xFF1B0A12))
                        .border(2.dp, palette.cardBorder, RoundedCornerShape(28.dp)),
                ) {
                    val activeBg = backdropList.getOrNull(backdropIdx).orEmpty()
                    if (activeBg.isNotBlank()) {
                        AsyncImage(
                            model = activeBg,
                            contentDescription = meta.title,
                            contentScale = ContentScale.Crop,
                            modifier = Modifier.fillMaxSize(),
                        )
                    }
                    Box(
                        modifier = Modifier
                            .fillMaxSize()
                            .background(
                                Brush.verticalGradient(
                                    0.0f to Color(0x441B0A12),
                                    0.42f to Color(0x661B0A12),
                                    0.78f to Color(0xD81B0A12),
                                    1.0f to Color(0xF81B0A12),
                                )
                            ),
                    )

                    // Top Save / Share floating capsule
                    Row(
                        modifier = Modifier
                            .align(Alignment.TopEnd)
                            .padding(14.dp)
                            .clip(CircleShape)
                            .background(Color(0x991B0A12))
                            .border(1.dp, Color(0x33FFFFFF), CircleShape)
                            .padding(4.dp),
                        horizontalArrangement = Arrangement.spacedBy(4.dp),
                    ) {
                        Box(
                            modifier = Modifier
                                .size(36.dp)
                                .clip(CircleShape)
                                .background(if (isSaved) Color(0xFFFF4D7C) else Color.Transparent)
                                .clickable {
                                    scope.launch {
                                        val saved = AppPreferences.toggleWatchlist(context, meta)
                                        PookieApi.syncWatchlistToggle(meta)
                                        Toast.makeText(
                                            context,
                                            if (saved) "Saved to Library" else "Removed from Library",
                                            Toast.LENGTH_SHORT,
                                        ).show()
                                    }
                                },
                            contentAlignment = Alignment.Center,
                        ) {
                            Icon(
                                if (isSaved) Icons.Rounded.Bookmark else Icons.Rounded.BookmarkBorder,
                                "Save",
                                tint = Color.White,
                                modifier = Modifier.size(18.dp),
                            )
                        }
                        Box(
                            modifier = Modifier
                                .size(36.dp)
                                .clip(CircleShape)
                                .clickable {
                                    val shareIntent = Intent(Intent.ACTION_SEND).apply {
                                        type = "text/plain"
                                        putExtra(
                                            Intent.EXTRA_TEXT,
                                            "${meta.title} on PookieM: ${PookieApi.BASE_URL}/movie/${meta.id}?type=${meta.type}",
                                        )
                                    }
                                    context.startActivity(Intent.createChooser(shareIntent, "Share title"))
                                },
                            contentAlignment = Alignment.Center,
                        ) {
                            Icon(Icons.Rounded.Share, "Share", tint = Color.White, modifier = Modifier.size(18.dp))
                        }
                    }

                    // Bottom Logo + Meta + Play
                    Column(
                        modifier = Modifier
                            .align(Alignment.BottomStart)
                            .fillMaxWidth()
                            .padding(20.dp),
                        verticalArrangement = Arrangement.spacedBy(8.dp),
                    ) {
                        if (activeLogo.isNotBlank()) {
                            AsyncImage(
                                model = activeLogo,
                                contentDescription = meta.title,
                                contentScale = ContentScale.Fit,
                                onSuccess = { logoLoaded = true },
                                modifier = Modifier
                                    .height(if (logoLoaded) 62.dp else 4.dp)
                                    .fillMaxWidth(0.75f),
                            )
                        }
                        if (!logoLoaded) {
                            Text(
                                text = meta.title.uppercase(),
                                fontFamily = DisplayFont,
                                color = Color.White,
                                fontSize = 32.sp,
                                lineHeight = 34.sp,
                            )
                        }

                        Row(
                            verticalAlignment = Alignment.CenterVertically,
                            horizontalArrangement = Arrangement.spacedBy(8.dp),
                        ) {
                            if (meta.rating > 0.0) {
                                Row(
                                    verticalAlignment = Alignment.CenterVertically,
                                    horizontalArrangement = Arrangement.spacedBy(3.dp),
                                ) {
                                    Icon(Icons.Rounded.Star, null, tint = Color(0xFFFFD166), modifier = Modifier.size(14.dp))
                                    Text(
                                        text = String.format("%.1f", meta.rating),
                                        fontFamily = MonoFont,
                                        color = Color(0xFFFFD166),
                                        fontSize = 12.sp,
                                        fontWeight = FontWeight.Bold,
                                    )
                                }
                            }
                            val tail = listOfNotNull(
                                meta.year.takeIf(String::isNotBlank),
                                meta.runtime.takeIf(String::isNotBlank),
                            ).joinToString(" · ")
                            if (tail.isNotBlank()) {
                                Text(tail, fontFamily = MonoFont, color = Color(0xDDFFFAFC), fontSize = 12.sp)
                            }
                            streams.firstOrNull()?.qualityBadge?.let { q ->
                                Box(
                                    modifier = Modifier
                                        .clip(RoundedCornerShape(6.dp))
                                        .background(Color(0x40FF4D7C))
                                        .border(1.dp, Color(0x88FF4D7C), RoundedCornerShape(6.dp))
                                        .padding(horizontal = 7.dp, vertical = 2.dp),
                                ) {
                                    Text(q, fontFamily = MonoFont, color = Color(0xFFFF9EC0), fontSize = 10.sp, fontWeight = FontWeight.Bold)
                                }
                            }
                        }

                        if (meta.genres.isNotEmpty()) {
                            Text(
                                text = meta.genres.take(4).joinToString("  ·  "),
                                fontFamily = SansFont,
                                color = Color(0xCCFFE4EF),
                                fontSize = 12.sp,
                            )
                        }

                        if (meta.overview.isNotBlank()) {
                            Text(
                                text = meta.overview,
                                fontFamily = SansFont,
                                color = Color(0xE0FFFAFC),
                                fontSize = 13.sp,
                                lineHeight = 19.sp,
                                maxLines = 4,
                                overflow = TextOverflow.Ellipsis,
                            )
                        }

                        streams.firstOrNull()?.let { first ->
                            Spacer(modifier = Modifier.height(4.dp))
                            Row(horizontalArrangement = Arrangement.spacedBy(10.dp)) {
                                Button(
                                    onClick = { playStream(first) },
                                    colors = ButtonDefaults.buttonColors(containerColor = palette.accent),
                                    shape = CircleShape,
                                ) {
                                    Icon(Icons.Rounded.PlayArrow, null, modifier = Modifier.size(18.dp))
                                    Spacer(modifier = Modifier.width(6.dp))
                                    Text(
                                        text = if ((savedProgress?.positionMs ?: 0L) > 15_000L) "Resume" else "Play ${first.qualityBadge}",
                                        fontFamily = SansFont,
                                        fontWeight = FontWeight.Bold,
                                    )
                                }
                                OutlinedButton(
                                    onClick = {
                                        scope.launch {
                                            AppPreferences.enqueueDownload(context, meta, first)
                                            Toast.makeText(
                                                context,
                                                "Offline download started (${first.qualityBadge})",
                                                Toast.LENGTH_SHORT,
                                            ).show()
                                        }
                                    },
                                    shape = CircleShape,
                                    border = BorderStroke(1.dp, Color(0x66FFFFFF)),
                                ) {
                                    Icon(Icons.Rounded.Download, null, tint = Color.White, modifier = Modifier.size(16.dp))
                                    Spacer(modifier = Modifier.width(6.dp))
                                    Text("Download", fontFamily = SansFont, color = Color.White, fontWeight = FontWeight.Bold)
                                }
                            }
                        }
                    }
                }
            }
        }

        if (extras.cast.isNotEmpty()) {
            item {
                Column(verticalArrangement = Arrangement.spacedBy(12.dp)) {
                    SectionHeadingNative(title = "Cast")
                    LazyRow(horizontalArrangement = Arrangement.spacedBy(12.dp)) {
                        items(extras.cast.take(14), key = { it.id }) { member ->
                            Column(
                                modifier = Modifier.width(74.dp),
                                horizontalAlignment = Alignment.CenterHorizontally,
                            ) {
                                Box(
                                    modifier = Modifier
                                        .size(66.dp)
                                        .clip(CircleShape)
                                        .background(palette.surfaceMuted)
                                        .border(1.5.dp, palette.cardBorder, CircleShape),
                                    contentAlignment = Alignment.Center,
                                ) {
                                    if (member.profileUrl.isNotBlank()) {
                                        AsyncImage(
                                            model = member.profileUrl,
                                            contentDescription = member.name,
                                            contentScale = ContentScale.Crop,
                                            modifier = Modifier.fillMaxSize(),
                                        )
                                    } else {
                                        Icon(Icons.Rounded.Person, null, tint = palette.inkSubtle)
                                    }
                                }
                                Spacer(modifier = Modifier.height(5.dp))
                                Text(
                                    text = member.name,
                                    fontFamily = SansFont,
                                    fontSize = 11.sp,
                                    fontWeight = FontWeight.Bold,
                                    color = palette.ink,
                                    maxLines = 1,
                                    overflow = TextOverflow.Ellipsis,
                                    textAlign = TextAlign.Center,
                                )
                                if (member.character.isNotBlank()) {
                                    Text(
                                        text = member.character,
                                        fontFamily = SansFont,
                                        fontSize = 9.5.sp,
                                        color = palette.inkSubtle,
                                        maxLines = 1,
                                        overflow = TextOverflow.Ellipsis,
                                        textAlign = TextAlign.Center,
                                    )
                                }
                            }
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
                                border = BorderStroke(1.5.dp, if (active) Color(0xFF1B0A12) else palette.border),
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
                                    fontFamily = SansFont,
                                    color = if (active) Color.White else palette.ink,
                                    fontSize = 12.sp,
                                    fontWeight = FontWeight.Bold,
                                    modifier = Modifier.padding(horizontal = 14.dp, vertical = 7.dp),
                                )
                            }
                        }
                    }
                    LazyRow(horizontalArrangement = Arrangement.spacedBy(12.dp)) {
                        items(seasonEpisodes, key = { it.id }) { ep ->
                            val active = ep.id == selectedEpisodeId
                            Surface(
                                shape = RoundedCornerShape(16.dp),
                                color = if (active) palette.accent else palette.surface,
                                border = BorderStroke(1.5.dp, if (active) Color(0xFF1B0A12) else palette.cardBorder),
                                modifier = Modifier
                                    .width(184.dp)
                                    .clickable { selectedEpisodeId = ep.id },
                            ) {
                                Column {
                                    if (ep.thumbnail.isNotBlank()) {
                                        AsyncImage(
                                            model = ep.thumbnail,
                                            contentDescription = ep.title,
                                            contentScale = ContentScale.Crop,
                                            modifier = Modifier
                                                .fillMaxWidth()
                                                .height(92.dp),
                                        )
                                    }
                                    Column(modifier = Modifier.padding(10.dp)) {
                                        Text(
                                            text = "EP ${ep.episode}",
                                            fontFamily = MonoFont,
                                            color = if (active) Color.White else palette.accent,
                                            fontSize = 10.sp,
                                            fontWeight = FontWeight.Bold,
                                        )
                                        Text(
                                            text = ep.title,
                                            fontFamily = SansFont,
                                            color = if (active) Color.White else palette.ink,
                                            fontSize = 12.5.sp,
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
        }

        item { SectionHeadingNative(title = "Files & Qualities") }

        if (loadingStreams) {
            item {
                Box(modifier = Modifier.fillMaxWidth().padding(24.dp), contentAlignment = Alignment.Center) {
                    CircularProgressIndicator(color = palette.accent)
                }
            }
        } else if (streams.isEmpty()) {
            item {
                Text(
                    text = "No playable files available right now for this title.",
                    fontFamily = SansFont,
                    color = palette.inkMuted,
                    fontSize = 13.sp,
                )
            }
        } else {
            items(streams, key = { it.id }) { stream ->
                Surface(
                    shape = RoundedCornerShape(20.dp),
                    color = palette.surface,
                    border = BorderStroke(1.5.dp, palette.cardBorder),
                    modifier = Modifier.fillMaxWidth(),
                ) {
                    Row(
                        modifier = Modifier.padding(14.dp),
                        verticalAlignment = Alignment.CenterVertically,
                        horizontalArrangement = Arrangement.spacedBy(10.dp),
                    ) {
                        Column(modifier = Modifier.weight(1f), verticalArrangement = Arrangement.spacedBy(5.dp)) {
                            Row(
                                horizontalArrangement = Arrangement.spacedBy(6.dp),
                                verticalAlignment = Alignment.CenterVertically,
                            ) {
                                Box(
                                    modifier = Modifier
                                        .clip(RoundedCornerShape(6.dp))
                                        .background(palette.accent)
                                        .border(1.dp, Color(0xFF1B0A12), RoundedCornerShape(6.dp))
                                        .padding(horizontal = 7.dp, vertical = 2.dp),
                                ) {
                                    Text(
                                        text = stream.qualityBadge,
                                        fontFamily = MonoFont,
                                        color = Color.White,
                                        fontSize = 10.sp,
                                        fontWeight = FontWeight.Bold,
                                    )
                                }
                                stream.formatTags.forEach { tag ->
                                    Box(
                                        modifier = Modifier
                                            .clip(RoundedCornerShape(6.dp))
                                            .background(palette.surfaceMuted)
                                            .border(1.dp, palette.border, RoundedCornerShape(6.dp))
                                            .padding(horizontal = 6.dp, vertical = 2.dp),
                                    ) {
                                        Text(
                                            text = tag,
                                            fontFamily = MonoFont,
                                            color = palette.ink,
                                            fontSize = 9.5.sp,
                                            fontWeight = FontWeight.Bold,
                                        )
                                    }
                                }
                                val sizeStr = FormatParser.formatBytes(stream.sizeBytes)
                                if (sizeStr.isNotBlank()) {
                                    Text(sizeStr, fontFamily = MonoFont, color = palette.inkSubtle, fontSize = 10.5.sp)
                                }
                            }
                            Text(
                                text = stream.fileName,
                                fontFamily = SansFont,
                                color = palette.inkMuted,
                                fontSize = 11.5.sp,
                                maxLines = 2,
                                overflow = TextOverflow.Ellipsis,
                            )
                        }

                        Box(
                            modifier = Modifier
                                .size(38.dp)
                                .clip(CircleShape)
                                .background(palette.accent)
                                .border(1.dp, Color(0xFF1B0A12), CircleShape)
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
                                .border(1.dp, palette.cardBorder, CircleShape)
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
                            Icon(Icons.Rounded.Download, "Download", tint = palette.ink, modifier = Modifier.size(18.dp))
                        }
                    }
                }
            }
        }

        if (related.isNotEmpty()) {
            item {
                Column(verticalArrangement = Arrangement.spacedBy(12.dp)) {
                    SectionHeadingNative(title = "More Like This")
                    val relState = rememberLazyListState()
                    LazyRow(state = relState, horizontalArrangement = Arrangement.spacedBy(12.dp)) {
                        items(related, key = { "rel_${it.id}" }) { rItem ->
                            MediaPosterCard(item = rItem, onClick = { onOpenMedia(rItem) })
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
        AppPreferences.downloads(context).collect { entries = it }
    }

    LaunchedEffect(entries) {
        while (entries.isNotEmpty()) {
            val next = mutableMapOf<Long, AppPreferences.DownloadProgress>()
            entries.forEach { e ->
                AppPreferences.queryProgress(context, e.downloadManagerId)?.let { next[e.downloadManagerId] = it }
            }
            progressMap = next
            delay(1200)
        }
    }

    LazyColumn(
        modifier = Modifier.fillMaxSize(),
        contentPadding = PaddingValues(top = 74.dp, start = 16.dp, end = 16.dp, bottom = 112.dp),
        verticalArrangement = Arrangement.spacedBy(14.dp),
    ) {
        item {
            Column(horizontalAlignment = Alignment.CenterHorizontally, modifier = Modifier.fillMaxWidth()) {
                PookieMWordmark(fontSize = 36.sp)
                Spacer(modifier = Modifier.height(14.dp))
                SectionHeadingNative(title = "Offline Downloads")
            }
        }

        if (entries.isEmpty()) {
            item {
                Surface(
                    shape = RoundedCornerShape(24.dp),
                    color = palette.surface,
                    border = BorderStroke(2.dp, palette.cardBorder),
                    modifier = Modifier.fillMaxWidth(),
                ) {
                    Column(
                        modifier = Modifier.padding(28.dp),
                        horizontalAlignment = Alignment.CenterHorizontally,
                    ) {
                        Icon(Icons.Rounded.Movie, null, tint = palette.accent, modifier = Modifier.size(36.dp))
                        Spacer(modifier = Modifier.height(10.dp))
                        Text("No offline files yet", fontFamily = DisplayFont, color = palette.ink, fontSize = 22.sp)
                        Spacer(modifier = Modifier.height(6.dp))
                        Text(
                            text = "Tap Download on any movie to save a real video file on your phone and play it offline anytime in Media3 ExoPlayer.",
                            fontFamily = SansFont,
                            color = palette.inkMuted,
                            fontSize = 13.sp,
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
                    border = BorderStroke(1.5.dp, palette.cardBorder),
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
                                fontFamily = SansFont,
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
                                fontFamily = MonoFont,
                                color = if (done) palette.accent else palette.inkMuted,
                                fontSize = 10.5.sp,
                                fontWeight = FontWeight.Bold,
                            )
                            if (!done) {
                                LinearProgressIndicator(
                                    progress = { pct },
                                    color = palette.accent,
                                    trackColor = palette.surfaceMuted,
                                    modifier = Modifier.fillMaxWidth().height(5.dp).clip(CircleShape),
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
                                            PlayerActivity.createIntent(context, playableUri, entry.title)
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
                                .clickable { scope.launch { AppPreferences.removeDownload(context, entry) } },
                            contentAlignment = Alignment.Center,
                        ) {
                            Icon(Icons.Rounded.Delete, "Delete", tint = palette.inkMuted, modifier = Modifier.size(16.dp))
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
    onOpenMedia: (MediaItem) -> Unit,
) {
    val palette = LocalPookiePalette.current
    val context = LocalContext.current
    val saved by AppPreferences.watchlist(context).collectAsState(initial = emptyList())

    Column(
        modifier = Modifier
            .fillMaxSize()
            .padding(top = 74.dp, start = 16.dp, end = 16.dp),
    ) {
        Column(horizontalAlignment = Alignment.CenterHorizontally, modifier = Modifier.fillMaxWidth()) {
            PookieMWordmark(fontSize = 36.sp)
            Spacer(modifier = Modifier.height(14.dp))
            SectionHeadingNative(title = "Saved Library")
        }
        Spacer(modifier = Modifier.height(14.dp))

        if (saved.isEmpty()) {
            Surface(
                shape = RoundedCornerShape(24.dp),
                color = palette.surface,
                border = BorderStroke(2.dp, palette.cardBorder),
                modifier = Modifier.fillMaxWidth(),
            ) {
                Column(
                    modifier = Modifier.padding(28.dp),
                    horizontalAlignment = Alignment.CenterHorizontally,
                    verticalArrangement = Arrangement.spacedBy(10.dp),
                ) {
                    Icon(Icons.Rounded.Bookmark, null, tint = palette.accent, modifier = Modifier.size(34.dp))
                    Text("No saved titles yet", fontFamily = DisplayFont, color = palette.ink, fontSize = 22.sp)
                    Text(
                        text = "Tap the Bookmark icon on any movie or hero card to save it here for quick access — even offline.",
                        fontFamily = SansFont,
                        color = palette.inkMuted,
                        fontSize = 13.sp,
                        textAlign = TextAlign.Center,
                    )
                    Button(
                        onClick = onOpenDownloads,
                        colors = ButtonDefaults.buttonColors(containerColor = palette.accent),
                        shape = CircleShape,
                    ) {
                        Text("Open Offline Downloads", fontFamily = SansFont, fontWeight = FontWeight.Bold)
                    }
                }
            }
        } else {
            LazyVerticalGrid(
                columns = GridCells.Fixed(3),
                contentPadding = PaddingValues(bottom = 112.dp),
                verticalArrangement = Arrangement.spacedBy(14.dp),
                horizontalArrangement = Arrangement.spacedBy(10.dp),
            ) {
                items(saved, key = { "wl_${it.id}" }) { item ->
                    MediaPosterCard(item = item, onClick = { onOpenMedia(item) }, width = 112.dp)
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
        contentPadding = PaddingValues(top = 74.dp, start = 16.dp, end = 16.dp, bottom = 112.dp),
        verticalArrangement = Arrangement.spacedBy(14.dp),
    ) {
        item {
            AuthProfileCard()
        }

        item {
            Surface(
                shape = RoundedCornerShape(26.dp),
                color = palette.surface,
                border = BorderStroke(2.dp, palette.cardBorder),
                modifier = Modifier.fillMaxWidth(),
            ) {
                Column(
                    modifier = Modifier.padding(24.dp),
                    horizontalAlignment = Alignment.CenterHorizontally,
                    verticalArrangement = Arrangement.spacedBy(8.dp),
                ) {
                    PookieMWordmark(fontSize = 42.sp, isFooter = true)
                    Text(
                        text = "Native Kotlin · Jetpack Compose · Media3 ExoPlayer",
                        fontFamily = SansFont,
                        color = palette.inkMuted,
                        fontSize = 12.sp,
                    )
                    Text(
                        text = "v${BuildConfig.VERSION_NAME}",
                        fontFamily = MonoFont,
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
                border = BorderStroke(1.5.dp, palette.cardBorder),
                modifier = Modifier.fillMaxWidth(),
            ) {
                Row(
                    modifier = Modifier.fillMaxWidth().padding(16.dp),
                    verticalAlignment = Alignment.CenterVertically,
                    horizontalArrangement = Arrangement.SpaceBetween,
                ) {
                    Column {
                        Text(
                            text = if (isDark) "Berry Dark Theme" else "Fade Light Theme",
                            fontFamily = SansFont,
                            color = palette.ink,
                            fontSize = 15.sp,
                            fontWeight = FontWeight.Bold,
                        )
                        Text(
                            text = "Matches PookieMovies web & get-app themes",
                            fontFamily = SansFont,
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
                border = BorderStroke(1.5.dp, palette.cardBorder),
                modifier = Modifier.fillMaxWidth(),
            ) {
                Column {
                    links.forEachIndexed { idx, (label, url) ->
                        Row(
                            modifier = Modifier
                                .fillMaxWidth()
                                .clickable { context.startActivity(Intent(Intent.ACTION_VIEW, Uri.parse(url))) }
                                .padding(horizontal = 16.dp, vertical = 14.dp),
                            verticalAlignment = Alignment.CenterVertically,
                            horizontalArrangement = Arrangement.SpaceBetween,
                        ) {
                            Text(label, fontFamily = SansFont, color = palette.ink, fontSize = 14.sp, fontWeight = FontWeight.SemiBold)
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
