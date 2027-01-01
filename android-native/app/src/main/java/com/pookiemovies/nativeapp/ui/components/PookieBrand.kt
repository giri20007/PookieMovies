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
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.rounded.ArrowBack
import androidx.compose.material.icons.rounded.Bookmark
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
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.draw.shadow
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.StrokeJoin
import androidx.compose.ui.graphics.drawscope.Stroke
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
import com.pookiemovies.nativeapp.ui.theme.LocalPookiePalette

@Composable
fun OutlinedRoseM(
    fontSize: TextUnit,
    strokeWidth: Float = 4f,
) {
    val style = TextStyle(
        fontSize = fontSize,
        fontWeight = FontWeight.Black,
        letterSpacing = (-0.5).sp,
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
    fontSize: TextUnit = 38.sp,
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
            fontSize = fontSize,
            fontWeight = FontWeight.Black,
            letterSpacing = (-0.5).sp,
            color = baseColor,
        )
        OutlinedRoseM(
            fontSize = fontSize,
            strokeWidth = if (fontSize.value >= 40f) 5.5f else 4f,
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
            Box(
                modifier = Modifier.size(22.dp),
                contentAlignment = Alignment.Center,
            ) {
                Icon(
                    imageVector = Icons.Rounded.LightMode,
                    contentDescription = "Fade light mode",
                    tint = if (!isDark) Color(0xFFC8225A) else Color(0xAAFFF6FA),
                    modifier = Modifier.size(13.dp),
                )
            }
            Box(
                modifier = Modifier.size(22.dp),
                contentAlignment = Alignment.Center,
            ) {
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
            .shadow(16.dp, CircleShape, ambientColor = Color.Black.copy(alpha = 0.45f)),
        shape = CircleShape,
        color = palette.capsuleBg,
        border = BorderStroke(1.dp, palette.capsuleBorder),
    ) {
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
                    fontSize = 18.sp,
                    fontWeight = FontWeight.Black,
                    color = Color(0xFFFFFAFC),
                )
                OutlinedRoseM(fontSize = 18.sp, strokeWidth = 2.6f)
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
                    fontSize = 10.sp,
                    fontWeight = FontWeight.ExtraBold,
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
            .shadow(20.dp, CircleShape, ambientColor = Color.Black.copy(alpha = 0.55f)),
        shape = CircleShape,
        color = palette.capsuleBg,
        border = BorderStroke(1.dp, palette.capsuleBorder),
    ) {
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

@Composable
fun SectionHeadingNative(
    title: String,
    modifier: Modifier = Modifier,
) {
    val palette = LocalPookiePalette.current
    Row(
        modifier = modifier.fillMaxWidth(),
        verticalAlignment = Alignment.CenterVertically,
        horizontalArrangement = Arrangement.spacedBy(12.dp),
    ) {
        Text(
            text = title.uppercase(),
            fontSize = 19.sp,
            fontWeight = FontWeight.Black,
            letterSpacing = 0.5.sp,
            color = palette.ink,
        )
        Box(
            modifier = Modifier
                .weight(1f)
                .height(1.dp)
                .background(palette.border),
        )
    }
}

@Composable
fun MediaPosterCard(
    item: MediaItem,
    onClick: () -> Unit,
    width: Dp = 136.dp,
    modifier: Modifier = Modifier,
) {
    val palette = LocalPookiePalette.current
    Column(
        modifier = modifier
            .width(width)
            .clickable { onClick() },
    ) {
        Box(
            modifier = Modifier
                .fillMaxWidth()
                .aspectRatio(2f / 3f)
                .clip(RoundedCornerShape(18.dp))
                .background(palette.surfaceMuted)
                .border(
                    width = 1.5.dp,
                    color = if (palette.isDark) Color(0x3DFFFFFF) else Color(0xFF1B0A12),
                    shape = RoundedCornerShape(18.dp),
                ),
        ) {
            AsyncImage(
                model = item.posterUrl,
                contentDescription = item.title,
                contentScale = ContentScale.Crop,
                modifier = Modifier.fillMaxSize(),
            )

            if (item.rating > 0.0) {
                Row(
                    modifier = Modifier
                        .align(Alignment.TopEnd)
                        .padding(8.dp)
                        .clip(RoundedCornerShape(8.dp))
                        .background(Color(0xE61B0A12))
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
                        color = palette.ink,
                        fontSize = 8.sp,
                        fontWeight = FontWeight.ExtraBold,
                    )
                }
            }
        }

        Spacer(modifier = Modifier.height(6.dp))

        Text(
            text = item.title,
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
                color = palette.inkSubtle,
                fontSize = 11.sp,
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
    val leadPad = if (rank >= 10) 56.dp else 38.dp

    Box(
        modifier = Modifier
            .width(136.dp + leadPad)
            .clickable { onClick() },
    ) {
        val rankStyle = TextStyle(
            fontSize = if (rank >= 10) 86.sp else 104.sp,
            fontWeight = FontWeight.Black,
            letterSpacing = (-4).sp,
        )
        Box(
            modifier = Modifier
                .align(Alignment.BottomStart)
                .padding(bottom = 36.dp),
        ) {
            Text(
                text = rank.toString(),
                style = rankStyle.copy(
                    color = palette.top10Stroke,
                    drawStyle = Stroke(width = 9f, join = StrokeJoin.Round),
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
            width = 136.dp,
            modifier = Modifier.padding(start = leadPad),
        )
    }
}
