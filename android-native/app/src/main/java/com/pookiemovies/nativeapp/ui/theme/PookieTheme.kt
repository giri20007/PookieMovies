package com.pookiemovies.nativeapp.ui.theme

import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Typography
import androidx.compose.material3.darkColorScheme
import androidx.compose.material3.lightColorScheme
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.runtime.staticCompositionLocalOf
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.text.font.Font
import androidx.compose.ui.text.font.FontFamily
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.sp
import com.pookiemovies.nativeapp.R

val DisplayFont = FontFamily(
    Font(R.font.anton, FontWeight.Normal),
    Font(R.font.anton, FontWeight.Bold),
    Font(R.font.anton, FontWeight.Black),
)

val SansFont = FontFamily(
    Font(R.font.space_grotesk_regular, FontWeight.Normal),
    Font(R.font.space_grotesk_medium, FontWeight.Medium),
    Font(R.font.space_grotesk_medium, FontWeight.SemiBold),
    Font(R.font.space_grotesk_bold, FontWeight.Bold),
    Font(R.font.space_grotesk_bold, FontWeight.ExtraBold),
)

val MonoFont = FontFamily(
    Font(R.font.jetbrains_mono_medium, FontWeight.Medium),
    Font(R.font.jetbrains_mono_bold, FontWeight.Bold),
    Font(R.font.jetbrains_mono_bold, FontWeight.ExtraBold),
)

val PookieTypography = Typography(
    displayLarge = TextStyle(fontFamily = DisplayFont, fontWeight = FontWeight.Normal, fontSize = 44.sp),
    displayMedium = TextStyle(fontFamily = DisplayFont, fontWeight = FontWeight.Normal, fontSize = 32.sp),
    headlineLarge = TextStyle(fontFamily = DisplayFont, fontWeight = FontWeight.Normal, fontSize = 26.sp),
    headlineMedium = TextStyle(fontFamily = DisplayFont, fontWeight = FontWeight.Normal, fontSize = 22.sp),
    titleLarge = TextStyle(fontFamily = SansFont, fontWeight = FontWeight.Bold, fontSize = 20.sp),
    titleMedium = TextStyle(fontFamily = SansFont, fontWeight = FontWeight.Bold, fontSize = 15.sp),
    bodyLarge = TextStyle(fontFamily = SansFont, fontWeight = FontWeight.Normal, fontSize = 15.sp),
    bodyMedium = TextStyle(fontFamily = SansFont, fontWeight = FontWeight.Normal, fontSize = 13.sp),
    labelLarge = TextStyle(fontFamily = SansFont, fontWeight = FontWeight.Bold, fontSize = 13.sp),
    labelMedium = TextStyle(fontFamily = MonoFont, fontWeight = FontWeight.Bold, fontSize = 11.sp),
    labelSmall = TextStyle(fontFamily = MonoFont, fontWeight = FontWeight.Medium, fontSize = 10.sp),
)

enum class PookieThemeMode { LIGHT, DARK }

data class PookiePalette(
    val mode: PookieThemeMode,
    val isDark: Boolean,
    val skyBrush: Brush,
    val pageBase: Color,
    val surface: Color,
    val surfaceMuted: Color,
    val ink: Color,
    val inkMuted: Color,
    val inkSubtle: Color,
    val border: Color,
    val cardBorder: Color,
    val cardShadow: Color,
    val accent: Color,
    val accentDeep: Color,
    val capsuleBg: Color,
    val capsuleBorder: Color,
    val top10Fill: Color,
    val top10Stroke: Color,
    val logoText: Color,
)

val FadeLightPalette = PookiePalette(
    mode = PookieThemeMode.LIGHT,
    isDark = false,
    skyBrush = Brush.verticalGradient(
        0.0f to Color(0xFFB54572),
        0.16f to Color(0xFFC9648D),
        0.34f to Color(0xFFE7B2C7),
        0.52f to Color(0xFFF6DAE6),
        1.0f to Color(0xFFF6DAE6),
    ),
    pageBase = Color(0xFFF6DAE6),
    surface = Color(0xFFFFFAFC),
    surfaceMuted = Color(0xFFFCEBF1),
    ink = Color(0xFF1B0A12),
    inkMuted = Color(0xFF5D3D4B),
    inkSubtle = Color(0xFF7D5D6B),
    border = Color(0x221B0A12),
    cardBorder = Color(0xFF1B0A12),
    cardShadow = Color(0xFF1B0A12),
    accent = Color(0xFFFF4D7C),
    accentDeep = Color(0xFFC8225A),
    capsuleBg = Color(0xFF1C0A12),
    capsuleBorder = Color(0x28FFFAFC),
    top10Fill = Color(0xFFFFFAFC),
    top10Stroke = Color(0xFF1B0A12),
    logoText = Color(0xFFFFF9FC),
)

val BerryDarkPalette = PookiePalette(
    mode = PookieThemeMode.DARK,
    isDark = true,
    skyBrush = Brush.verticalGradient(
        0.0f to Color(0xFF8B2D52),
        0.42f to Color(0xFF6D2241),
        1.0f to Color(0xFF4F172F),
    ),
    pageBase = Color(0xFF4F172F),
    surface = Color(0xFF421327),
    surfaceMuted = Color(0xFF551B34),
    ink = Color(0xFFFFF8FB),
    inkMuted = Color(0xE0FFE4EF),
    inkSubtle = Color(0xB3FFD6E8),
    border = Color(0x2EFFFFFF),
    cardBorder = Color(0x3DFFFFFF),
    cardShadow = Color(0x9914040C),
    accent = Color(0xFFFF4D7C),
    accentDeep = Color(0xFFFF9EC0),
    capsuleBg = Color(0xFF1C0A12),
    capsuleBorder = Color(0x33FFFFFF),
    top10Fill = Color(0xFF3B1023),
    top10Stroke = Color(0xFFFF9EC0),
    logoText = Color(0xFFFFF8FB),
)

val LocalPookiePalette = staticCompositionLocalOf { FadeLightPalette }

private val LightScheme = lightColorScheme(
    primary = Color(0xFFFF4D7C),
    onPrimary = Color.White,
    background = Color(0xFFF6DAE6),
    onBackground = Color(0xFF1B0A12),
    surface = Color(0xFFFFFAFC),
    onSurface = Color(0xFF1B0A12),
)

private val DarkScheme = darkColorScheme(
    primary = Color(0xFFFF4D7C),
    onPrimary = Color.White,
    background = Color(0xFF4F172F),
    onBackground = Color(0xFFFFF8FB),
    surface = Color(0xFF421327),
    onSurface = Color(0xFFFFF8FB),
)

@Composable
fun PookieMoviesTheme(
    mode: PookieThemeMode,
    content: @Composable () -> Unit,
) {
    val palette = if (mode == PookieThemeMode.DARK) BerryDarkPalette else FadeLightPalette
    val colorScheme = if (mode == PookieThemeMode.DARK) DarkScheme else LightScheme

    CompositionLocalProvider(LocalPookiePalette provides palette) {
        MaterialTheme(
            colorScheme = colorScheme,
            typography = PookieTypography,
            content = content,
        )
    }
}
