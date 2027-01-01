package com.pookiemovies.nativeapp.ui.components

import androidx.compose.animation.core.Spring
import androidx.compose.animation.core.animateDpAsState
import androidx.compose.animation.core.spring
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
import androidx.compose.foundation.layout.offset
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.lazy.LazyRow
import androidx.compose.foundation.lazy.rememberLazyListState
import androidx.compose.foundation.lazy.items
import androidx.compose.ui.platform.LocalContext
import coil.request.ImageRequest
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.rounded.ArrowBack
import androidx.compose.material.icons.rounded.Bookmark
import androidx.compose.material.icons.rounded.ChevronRight
import androidx.compose.material.icons.rounded.DarkMode
import androidx.compose.material.icons.rounded.Download
import androidx.compose.material.icons.rounded.Home
import androidx.compose.material.icons.rounded.LightMode
import androidx.compose.material.icons.rounded.Person
import androidx.compose.material.icons.rounded.Refresh
import androidx.compose.material.icons.rounded.Search
import androidx.compose.material.icons.rounded.Star
import androidx.compose.material3.Icon
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.draw.drawBehind
import androidx.compose.ui.draw.shadow
import androidx.compose.ui.geometry.CornerRadius
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.StrokeJoin
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.graphics.graphicsLayer
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.TextUnit
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import coil.compose.AsyncImage
import com.pookiemovies.nativeapp.data.MediaItem
import com.pookiemovies.nativeapp.ui.theme.DisplayFont
import com.pookiemovies.nativeapp.ui.theme.LocalPookiePalette
import com.pookiemovies.nativeapp.ui.theme.MonoFont
import com.pookiemovies.nativeapp.ui.theme.SansFont

@Composable
fun OutlinedRoseM(
    fontSize: TextUnit,
    strokeWidth: Float = 5f,
) {
    val style = TextStyle(
        fontFamily = DisplayFont,
        fontSize = fontSize,
        fontWeight = FontWeight.Normal,
        letterSpacing = 0.8.sp,
    )
    Box(contentAlignment = Alignment.Center) {
        Text(
            text = "M",
            style = style.copy(
                color = Color(0xFF1B0A12),
                drawStyle = Stroke(width = strokeWidth, join = StrokeJoin.Round),
            ),
        )
        Text(
            text = "M",
            style = style.copy(color = Color(0xFFFF4D7C)),
        )
    }
}

@Composable
fun PookieMWordmark(
    fontSize: TextUnit = 42.sp,
    isFooter: Boolean = false,
) {
    val palette = LocalPookiePalette.current
    val baseColor = if (isFooter) palette.ink else Color(0xFFFFF9FC)

    Row(
        verticalAlignment = Alignment.CenterVertically,
        horizontalArrangement = Arrangement.Center,
    ) {
        Text(
            text = "Pookie",
            style = TextStyle(
                fontFamily = DisplayFont,
                fontSize = fontSize,
                letterSpacing = 0.8.sp,
                color = baseColor,
                shadow = androidx.compose.ui.graphics.Shadow(
                    color = Color(0x661B0A12),
                    offset = Offset(0f, 3f),
                    blurRadius = 2f,
                ),
            ),
        )
        OutlinedRoseM(
            fontSize = fontSize,
            strokeWidth = if (fontSize.value >= 46f) 6f else 4.5f,
        )
    }
}

@Composable
fun ThemeTogglePill(
    isDark: Boolean,
    onToggle: () -> Unit,
) {
    val knobOffset by animateDpAsState(
        targetValue = if (isDark) 22.dp else 0.dp,
        animationSpec = spring(stiffness = Spring.StiffnessMediumLow),
        label = "themeKnob",
    )

    Box(
        modifier = Modifier
            .width(50.dp)
            .height(28.dp)
            .clip(CircleShape)
            .background(Color(0x24FFF8FB))
            .border(1.dp, Color(0x3DFFFFFF), CircleShape)
            .clickable { onToggle() }
            .padding(3.dp),
    ) {
        Box(
            modifier = Modifier
                .offset(x = knobOffset)
                .size(22.dp)
                .clip(CircleShape)
                .background(Color(0xFFFFFAFC)),
        )
        Row(
            modifier = Modifier.fillMaxSize(),
            verticalAlignment = Alignment.CenterVertically,
            horizontalArrangement = Arrangement.SpaceBetween,
        ) {
            Box(modifier = Modifier.size(22.dp), contentAlignment = Alignment.Center) {
                Icon(
                    imageVector = Icons.Rounded.LightMode,
                    contentDescription = "Fade light mode",
                    tint = if (!isDark) Color(0xFFC8225A) else Color(0xAAFFF6FA),
                    modifier = Modifier.size(13.dp),
                )
            }
            Box(modifier = Modifier.size(22.dp), contentAlignment = Alignment.Center) {
                Icon(
                    imageVector = Icons.Rounded.DarkMode,
                    contentDescription = "Berry dark mode",
                    tint = if (isDark) Color(0xFF6D2241) else Color(0xAAFFF6FA),
                    modifier = Modifier.size(13.dp),
                )
            }
        }
    }
}

@Composable
fun TopInkCapsule(
    label: String,
    isDark: Boolean,
    onToggleTheme: () -> Unit,
    onBrandClick: () -> Unit,
    onSearchClick: (() -> Unit)? = null,
    onRefreshClick: (() -> Unit)? = null,
    onBackClick: (() -> Unit)? = null,
    modifier: Modifier = Modifier,
) {
    val palette = LocalPookiePalette.current

    Surface(
        modifier = modifier
            .shadow(18.dp, CircleShape, ambientColor = Color.Black.copy(alpha = 0.5f)),
        shape = CircleShape,
        color = palette.capsuleBg,
        border = BorderStroke(1.2.dp, palette.capsuleBorder),
    ) {
        Box {
            Box(
                modifier = Modifier
                    .align(Alignment.TopCenter)
                    .fillMaxWidth(0.75f)
                    .height(1.dp)
                    .background(
                        Brush.horizontalGradient(
                            listOf(Color.Transparent, Color(0x4DFFFFFF), Color.Transparent),
                        )
                    ),
            )
            Row(
                modifier = Modifier.padding(horizontal = 10.dp, vertical = 6.dp),
                verticalAlignment = Alignment.CenterVertically,
                horizontalArrangement = Arrangement.spacedBy(8.dp),
            ) {
                Row(
                    modifier = Modifier
                        .clip(CircleShape)
                        .clickable { onBrandClick() }
                        .padding(horizontal = 8.dp, vertical = 2.dp),
                    verticalAlignment = Alignment.CenterVertically,
                ) {
                    Text(
                        text = "Pk",
                        fontFamily = DisplayFont,
                        fontSize = 19.sp,
                        letterSpacing = 0.4.sp,
                        color = Color(0xFFFFFAFC),
                    )
                    OutlinedRoseM(fontSize = 19.sp, strokeWidth = 3f)
                }

                Box(
                    modifier = Modifier
                        .width(1.dp)
                        .height(16.dp)
                        .background(Color(0x28FFFAFC)),
                )

                Box(
                    modifier = Modifier
                        .clip(CircleShape)
                        .background(
                            Brush.verticalGradient(
                                listOf(Color(0xFFFF5F8A), Color(0xFFFF4173)),
                            )
                        )
                        .padding(horizontal = 12.dp, vertical = 5.dp),
                ) {
                    Text(
                        text = label.uppercase(),
                        fontFamily = MonoFont,
                        fontSize = 10.sp,
                        fontWeight = FontWeight.Bold,
                        letterSpacing = 0.8.sp,
                        color = Color(0xFFFFFAFC),
                        maxLines = 1,
                    )
                }

                if (onBackClick != null) {
                    CapsuleIconButton(Icons.Rounded.ArrowBack, "Back", onBackClick)
                }
                if (onSearchClick != null) {
                    CapsuleIconButton(Icons.Rounded.Search, "Search", onSearchClick)
                }
                if (onRefreshClick != null) {
                    CapsuleIconButton(Icons.Rounded.Refresh, "Refresh", onRefreshClick)
                }

                Box(
                    modifier = Modifier
                        .width(1.dp)
                        .height(16.dp)
                        .background(Color(0x28FFFAFC)),
                )

                ThemeTogglePill(isDark = isDark, onToggle = onToggleTheme)
            }
        }
    }
}

@Composable
private fun CapsuleIconButton(
    icon: ImageVector,
    description: String,
    onClick: () -> Unit,
) {
    Box(
        modifier = Modifier
            .size(30.dp)
            .clip(CircleShape)
            .clickable { onClick() },
        contentAlignment = Alignment.Center,
    ) {
        Icon(
            imageVector = icon,
            contentDescription = description,
            tint = Color(0xCCFFFAFC),
            modifier = Modifier.size(16.dp),
        )
    }
}

enum class AppTab(val route: String, val label: String, val icon: ImageVector) {
    HOME("home", "Home", Icons.Rounded.Home),
    SEARCH("search", "Search", Icons.Rounded.Search),
    DOWNLOADS("downloads", "Downloads", Icons.Rounded.Download),
    LIBRARY("library", "Library", Icons.Rounded.Bookmark),
    PROFILE("profile", "Profile", Icons.Rounded.Person),
}

@Composable
fun BottomInkDock(
    activeTab: AppTab,
    onSelect: (AppTab) -> Unit,
    modifier: Modifier = Modifier,
) {
    val palette = LocalPookiePalette.current
    val tabWidth = 60.dp
    val activeIdx = AppTab.entries.indexOf(activeTab).coerceAtLeast(0)
    val pillOffset by animateDpAsState(
        targetValue = tabWidth * activeIdx,
        animationSpec = spring(dampingRatio = 0.72f, stiffness = Spring.StiffnessMediumLow),
        label = "bottomPill",
    )

    Surface(
        modifier = modifier
            .shadow(22.dp, CircleShape, ambientColor = Color.Black.copy(alpha = 0.55f)),
        shape = CircleShape,
        color = palette.capsuleBg,
        border = BorderStroke(1.2.dp, palette.capsuleBorder),
    ) {
        Box {
            Box(
                modifier = Modifier
                    .align(Alignment.TopCenter)
                    .fillMaxWidth(0.7f)
                    .height(1.dp)
                    .background(
                        Brush.horizontalGradient(
                            listOf(Color.Transparent, Color(0x4DFFFFFF), Color.Transparent),
                        )
                    ),
            )
            Box(modifier = Modifier.padding(6.dp)) {
                Box(
                    modifier = Modifier
                        .offset(x = pillOffset)
                        .width(tabWidth)
                        .height(44.dp)
                        .clip(CircleShape)
                        .background(
                            Brush.verticalGradient(
                                listOf(Color(0xFFFF5F8A), Color(0xFFFF4173)),
                            )
                        ),
                )
                Row(verticalAlignment = Alignment.CenterVertically) {
                    AppTab.entries.forEach { tab ->
                        val selected = tab == activeTab
                        Box(
                            modifier = Modifier
                                .width(tabWidth)
                                .height(44.dp)
                                .clip(CircleShape)
                                .clickable { onSelect(tab) },
                            contentAlignment = Alignment.Center,
                        ) {
                            Icon(
                                imageVector = tab.icon,
                                contentDescription = tab.label,
                                tint = if (selected) Color(0xFFFFFAFC) else Color(0x88FFFAFC),
                                modifier = Modifier.size(if (selected) 21.dp else 19.dp),
                            )
                        }
                    }
                }
            }
        }
    }
}

@Composable
fun SectionHeadingNative(
    title: String,
    showArrow: Boolean = false,
    onClick: (() -> Unit)? = null,
    modifier: Modifier = Modifier,
) {
    val palette = LocalPookiePalette.current
    Row(
        modifier = modifier
            .fillMaxWidth()
            .then(if (onClick != null) Modifier.clickable { onClick() } else Modifier),
        verticalAlignment = Alignment.CenterVertically,
        horizontalArrangement = Arrangement.spacedBy(12.dp),
    ) {
        Text(
            text = title,
            fontFamily = DisplayFont,
            fontSize = 22.sp,
            letterSpacing = 0.5.sp,
            color = palette.ink,
        )
        Box(
            modifier = Modifier
                .weight(1f)
                .height(1.dp)
                .background(palette.border),
        )
        if (showArrow) {
            Icon(
                imageVector = Icons.Rounded.ChevronRight,
                contentDescription = null,
                tint = palette.inkSubtle,
                modifier = Modifier.size(18.dp),
            )
        }
    }
}

/** Tactile hard-shadow 2:3 movie poster card with official bottom logo overlay & crisp stickers. */
@Composable
fun MediaPosterCard(
    item: MediaItem,
    onClick: () -> Unit,
    width: Dp = 148.dp,
    modifier: Modifier = Modifier,
) {
    val palette = LocalPookiePalette.current
    val context = LocalContext.current
    val posterReq = remember(item.posterUrl) {
        ImageRequest.Builder(context)
            .data(item.posterUrl)
            .size(360, 540)
            .build()
    }
    val logoReq = remember(item.logoUrl) {
        if (item.logoUrl.isBlank()) null
        else ImageRequest.Builder(context)
            .data(item.logoUrl)
            .size(320, 120)
            .build()
    }

    Column(
        modifier = modifier
            .width(width)
            .clickable { onClick() },
    ) {
        Box(
            modifier = Modifier
                .fillMaxWidth()
                .aspectRatio(2f / 3f)
                .clip(RoundedCornerShape(20.dp))
                .background(palette.surfaceMuted)
                .border(
                    width = 2.dp,
                    color = palette.cardBorder,
                    shape = RoundedCornerShape(20.dp),
                ),
        ) {
            AsyncImage(
                model = posterReq,
                contentDescription = item.title,
                contentScale = ContentScale.Crop,
                modifier = Modifier.fillMaxSize(),
            )

            // Bottom vignette + official title logo (GPU gradient, zero state flip on scroll)
            Box(
                modifier = Modifier
                    .align(Alignment.BottomCenter)
                    .fillMaxWidth()
                    .height(82.dp)
                    .background(
                        Brush.verticalGradient(
                            listOf(Color.Transparent, Color(0x8A1B0A12), Color(0xE01B0A12))
                        )
                    ),
                contentAlignment = Alignment.BottomCenter,
            ) {
                if (logoReq != null) {
                    AsyncImage(
                        model = logoReq,
                        contentDescription = null,
                        contentScale = ContentScale.Fit,
                        modifier = Modifier
                            .padding(horizontal = 10.dp, vertical = 10.dp)
                            .height(34.dp)
                            .fillMaxWidth(0.86f),
                    )
                }
            }

            if (item.rating > 0.0) {
                Row(
                    modifier = Modifier
                        .align(Alignment.TopEnd)
                        .padding(8.dp)
                        .clip(RoundedCornerShape(6.dp))
                        .background(Color(0xFF1B0A12))
                        .border(1.dp, Color(0x33FFFAFC), RoundedCornerShape(6.dp))
                        .padding(horizontal = 6.dp, vertical = 2.dp),
                    verticalAlignment = Alignment.CenterVertically,
                    horizontalArrangement = Arrangement.spacedBy(3.dp),
                ) {
                    Icon(
                        imageVector = Icons.Rounded.Star,
                        contentDescription = null,
                        tint = Color(0xFFFF4D7C),
                        modifier = Modifier.size(10.dp),
                    )
                    Text(
                        text = String.format("%.1f", item.rating),
                        fontFamily = MonoFont,
                        color = Color(0xFFFFFAFC),
                        fontSize = 10.sp,
                        fontWeight = FontWeight.Bold,
                    )
                }
            }

            if (item.type == "series") {
                Box(
                    modifier = Modifier
                        .align(Alignment.TopStart)
                        .padding(8.dp)
                        .clip(RoundedCornerShape(6.dp))
                        .background(palette.surface)
                        .border(1.dp, Color(0xFF1B0A12), RoundedCornerShape(6.dp))
                        .padding(horizontal = 6.dp, vertical = 2.dp),
                ) {
                    Text(
                        text = "SERIES",
                        fontFamily = MonoFont,
                        color = palette.ink,
                        fontSize = 8.5.sp,
                        fontWeight = FontWeight.Bold,
                    )
                }
            }
        }

        Spacer(modifier = Modifier.height(7.dp))

        Text(
            text = item.title,
            fontFamily = SansFont,
            color = palette.ink,
            fontSize = 13.sp,
            fontWeight = FontWeight.Bold,
            maxLines = 1,
            overflow = TextOverflow.Ellipsis,
        )

        val meta = listOfNotNull(
            item.year.takeIf(String::isNotBlank),
            item.genres.firstOrNull(),
        ).joinToString(" · ")
        if (meta.isNotBlank()) {
            Text(
                text = meta,
                fontFamily = MonoFont,
                color = palette.inkSubtle,
                fontSize = 10.sp,
                fontWeight = FontWeight.Medium,
                maxLines = 1,
                overflow = TextOverflow.Ellipsis,
            )
        }
    }
}

@Composable
fun Top10PosterCard(
    item: MediaItem,
    rank: Int,
    onClick: () -> Unit,
) {
    val palette = LocalPookiePalette.current
    val leadPad = if (rank >= 10) 64.dp else 40.dp

    Box(
        modifier = Modifier
            .width(148.dp + leadPad)
            .clickable { onClick() },
    ) {
        val rankStyle = TextStyle(
            fontFamily = DisplayFont,
            fontSize = if (rank >= 10) 98.sp else 122.sp,
            letterSpacing = (-2).sp,
        )
        Box(
            modifier = Modifier
                .align(Alignment.BottomStart)
                .padding(bottom = 30.dp),
        ) {
            Text(
                text = rank.toString(),
                style = rankStyle.copy(
                    color = palette.top10Stroke,
                    drawStyle = Stroke(width = 11f, join = StrokeJoin.Round),
                ),
            )
            Text(
                text = rank.toString(),
                style = rankStyle.copy(color = palette.top10Fill),
            )
        }

        MediaPosterCard(
            item = item,
            onClick = onClick,
            width = 148.dp,
            modifier = Modifier.padding(start = leadPad),
        )
    }
}

private val GENRE_LIST = listOf(
    "Action" to Color(0xFF3B0D1E),
    "Romance" to Color(0xFF5C1330),
    "Thriller" to Color(0xFF281226),
    "Comedy" to Color(0xFF4A152C),
    "Sci-Fi" to Color(0xFF1F1235),
    "Anime" to Color(0xFF54123B),
    "Horror" to Color(0xFF240914),
    "Drama" to Color(0xFF2B1320),
    "Adventure" to Color(0xFF31172A),
    "Crime" to Color(0xFF2D0F1B),
    "Mystery" to Color(0xFF211026),
    "Fantasy" to Color(0xFF33132B),
)

@Composable
fun GenreTilesStrip(
    pool: List<MediaItem>,
    onSelectGenre: (String) -> Unit,
) {
    val palette = LocalPookiePalette.current
    val tiles = remember(pool) {
        val used = mutableSetOf<String>()
        GENRE_LIST.map { (name, bg) ->
            val match = pool.firstOrNull {
                it.id !in used &&
                    (it.backdropUrl.isNotBlank() || it.posterUrl.isNotBlank()) &&
                    it.genres.any { g -> g.equals(name, ignoreCase = true) }
            } ?: pool.firstOrNull {
                it.genres.any { g -> g.equals(name, ignoreCase = true) }
            }
            if (match != null) used += match.id
            Triple(name, bg, match?.backdropUrl?.ifBlank { match.posterUrl }.orEmpty())
        }
    }

    Column(verticalArrangement = Arrangement.spacedBy(12.dp)) {
        SectionHeadingNative(
            title = "Genres",
            showArrow = true,
            modifier = Modifier.padding(horizontal = 16.dp),
        )
        val rowState = rememberLazyListState()
        val ctx = LocalContext.current
        LazyRow(
            state = rowState,
            contentPadding = PaddingValues(horizontal = 16.dp),
            horizontalArrangement = Arrangement.spacedBy(12.dp),
        ) {
            items(tiles, key = { it.first }, contentType = { "genreTile" }) { (name, bg, img) ->
                val tileReq = remember(img) {
                    if (img.isBlank()) null
                    else ImageRequest.Builder(ctx).data(img).size(420, 236).build()
                }
                Box(
                    modifier = Modifier
                        .width(166.dp)
                        .aspectRatio(16f / 9f)
                        .clip(RoundedCornerShape(18.dp))
                        .background(bg)
                        .border(2.dp, palette.cardBorder, RoundedCornerShape(18.dp))
                        .clickable { onSelectGenre(name) },
                ) {
                    if (tileReq != null) {
                        AsyncImage(
                            model = tileReq,
                            contentDescription = name,
                            contentScale = ContentScale.Crop,
                            modifier = Modifier.fillMaxSize(),
                        )
                    }
                    Box(
                        modifier = Modifier
                            .fillMaxSize()
                            .background(
                                Brush.verticalGradient(
                                    listOf(Color.Transparent, Color(0xCC1B0A12)),
                                )
                            ),
                    )
                    Row(
                        modifier = Modifier
                            .align(Alignment.BottomStart)
                            .fillMaxWidth()
                            .padding(horizontal = 12.dp, vertical = 10.dp),
                        horizontalArrangement = Arrangement.SpaceBetween,
                        verticalAlignment = Alignment.CenterVertically,
                    ) {
                        Text(
                            text = name,
                            fontFamily = SansFont,
                            fontWeight = FontWeight.Bold,
                            fontSize = 14.sp,
                            color = Color(0xFFFFFAFC),
                        )
                        Icon(
                            imageVector = Icons.Rounded.ChevronRight,
                            contentDescription = null,
                            tint = Color(0xFFFF4D7C),
                            modifier = Modifier.size(16.dp),
                        )
                    }
                }
            }
        }
    }
}

private data class MoodCardSpec(
    val id: String,
    val title: String,
    val subtitle: String,
    val colorA: Color,
    val colorB: Color,
    val accent: Color,
)

private val MOOD_SPECS = listOf(
    MoodCardSpec("Romance", "Romance", "Love stories & late-night feels", Color(0xFF4A122C), Color(0xFF1B0A12), Color(0xFFFF4D7C)),
    MoodCardSpec("Action", "Action", "High stakes & adrenaline", Color(0xFF3B1525), Color(0xFF14070E), Color(0xFFFF6B4A)),
    MoodCardSpec("Thriller", "Thriller", "Twists you never saw coming", Color(0xFF2A1A2E), Color(0xFF0F0812), Color(0xFFFF4D7C)),
    MoodCardSpec("Comedy", "Comedy", "Easy laughs & feel-good picks", Color(0xFF471F1B), Color(0xFF1B0A12), Color(0xFFFBBF24)),
    MoodCardSpec("Sci-Fi", "Sci-Fi", "Space, time & mind-benders", Color(0xFF172B3D), Color(0xFF100A18), Color(0xFF38BDF8)),
    MoodCardSpec("Anime", "Anime", "Iconic arcs & animated worlds", Color(0xFF2B1749), Color(0xFF15091F), Color(0xFFC084FC)),
)

@Composable
fun ExploreMoodsStrip(
    pool: List<MediaItem>,
    onSelectMood: (String) -> Unit,
) {
    val palette = LocalPookiePalette.current
    Column(verticalArrangement = Arrangement.spacedBy(12.dp)) {
        SectionHeadingNative(
            title = "Explore Moods",
            showArrow = true,
            modifier = Modifier.padding(horizontal = 16.dp),
        )
        LazyRow(
            contentPadding = PaddingValues(horizontal = 16.dp),
            horizontalArrangement = Arrangement.spacedBy(14.dp),
        ) {
            items(MOOD_SPECS, key = { it.id }) { mood ->
                val thumbs = remember(pool, mood.id) {
                    pool.filter {
                        it.posterUrl.isNotBlank() &&
                            it.genres.any { g -> g.equals(mood.id, ignoreCase = true) }
                    }.take(2)
                }
                Box(
                    modifier = Modifier
                        .width(236.dp)
                        .height(142.dp)
                        .clip(RoundedCornerShape(22.dp))
                        .background(Brush.linearGradient(listOf(mood.colorA, mood.colorB)))
                        .border(2.dp, palette.cardBorder, RoundedCornerShape(22.dp))
                        .clickable { onSelectMood(mood.id) }
                        .padding(16.dp),
                ) {
                    // Tilted mini poster stack on right
                    thumbs.forEachIndexed { idx, m ->
                        AsyncImage(
                            model = m.posterUrl,
                            contentDescription = null,
                            contentScale = ContentScale.Crop,
                            modifier = Modifier
                                .align(Alignment.CenterEnd)
                                .offset(x = if (idx == 0) (-18).dp else 6.dp, y = if (idx == 0) (-6).dp else 8.dp)
                                .width(56.dp)
                                .height(82.dp)
                                .graphicsLayer { rotationZ = if (idx == 0) -10f else 8f }
                                .clip(RoundedCornerShape(10.dp))
                                .border(1.5.dp, Color(0x55FFFFFF), RoundedCornerShape(10.dp)),
                        )
                    }
                    Column(
                        modifier = Modifier
                            .align(Alignment.BottomStart)
                            .fillMaxWidth(0.62f),
                        verticalArrangement = Arrangement.spacedBy(4.dp),
                    ) {
                        Box(
                            modifier = Modifier
                                .clip(CircleShape)
                                .background(mood.accent.copy(alpha = 0.25f))
                                .padding(horizontal = 8.dp, vertical = 2.dp),
                        ) {
                            Text(
                                text = "MOOD",
                                fontFamily = MonoFont,
                                fontSize = 8.5.sp,
                                fontWeight = FontWeight.Bold,
                                color = mood.accent,
                            )
                        }
                        Text(
                            text = mood.title,
                            fontFamily = DisplayFont,
                            fontSize = 24.sp,
                            letterSpacing = 0.4.sp,
                            color = Color.White,
                        )
                        Text(
                            text = mood.subtitle,
                            fontFamily = SansFont,
                            fontSize = 11.sp,
                            color = Color(0xCCFFE4EF),
                            maxLines = 2,
                        )
                    }
                }
            }
        }
    }
}
