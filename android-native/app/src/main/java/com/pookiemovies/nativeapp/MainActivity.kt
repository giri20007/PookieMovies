package com.pookiemovies.nativeapp

import android.os.Bundle
import androidx.activity.ComponentActivity
import androidx.activity.compose.BackHandler
import androidx.activity.compose.setContent
import androidx.activity.enableEdgeToEdge
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.navigationBarsPadding
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.statusBarsPadding
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.collectAsState
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.unit.dp
import com.pookiemovies.nativeapp.data.AppPreferences
import com.pookiemovies.nativeapp.data.HomeSections
import com.pookiemovies.nativeapp.data.MediaItem
import com.pookiemovies.nativeapp.data.PookieApi
import com.pookiemovies.nativeapp.ui.components.AppTab
import com.pookiemovies.nativeapp.ui.components.BottomInkDock
import com.pookiemovies.nativeapp.ui.components.TopInkCapsule
import com.pookiemovies.nativeapp.ui.screens.DetailScreen
import com.pookiemovies.nativeapp.ui.screens.DownloadsScreen
import com.pookiemovies.nativeapp.ui.screens.HomeScreen
import com.pookiemovies.nativeapp.ui.screens.LibraryScreen
import com.pookiemovies.nativeapp.ui.screens.ProfileScreen
import com.pookiemovies.nativeapp.ui.screens.SearchScreen
import com.pookiemovies.nativeapp.ui.theme.LocalPookiePalette
import com.pookiemovies.nativeapp.ui.theme.PookieMoviesTheme
import com.pookiemovies.nativeapp.ui.theme.PookieThemeMode
import kotlinx.coroutines.launch

class MainActivity : ComponentActivity() {
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        enableEdgeToEdge()

        setContent {
            val context = LocalContext.current
            val scope = rememberCoroutineScope()
            val savedMode by AppPreferences.themeMode(context).collectAsState(initial = "light")
            val themeMode = if (savedMode == "dark") PookieThemeMode.DARK else PookieThemeMode.LIGHT

            PookieMoviesTheme(mode = themeMode) {
                PookieMoviesNativeApp(
                    isDark = themeMode == PookieThemeMode.DARK,
                    onToggleTheme = {
                        scope.launch {
                            val next = if (themeMode == PookieThemeMode.DARK) "light" else "dark"
                            AppPreferences.setThemeMode(context, next)
                        }
                    },
                )
            }
        }
    }
}

@Composable
private fun PookieMoviesNativeApp(
    isDark: Boolean,
    onToggleTheme: () -> Unit,
) {
    val palette = LocalPookiePalette.current
    val context = LocalContext.current
    val scope = rememberCoroutineScope()

    var activeTab by remember { mutableStateOf(AppTab.HOME) }
    var selectedMedia by remember { mutableStateOf<MediaItem?>(null) }
    var selectedGenre by remember { mutableStateOf("") }

    var homeSections by remember { mutableStateOf<HomeSections?>(null) }
    var loadingHome by remember { mutableStateOf(true) }
    var offlineHome by remember { mutableStateOf(false) }

    fun loadHome() {
        scope.launch {
            loadingHome = true
            offlineHome = false
            val res = PookieApi.fetchHomeSections()
            val hasData = res.hero.isNotEmpty() || res.top10.isNotEmpty() || res.newMovies.isNotEmpty()
            if (hasData) {
                homeSections = res
            } else {
                offlineHome = true
            }
            loadingHome = false
        }
    }

    LaunchedEffect(Unit) {
        AppPreferences.sessionCookie(context).collect { saved ->
            if (saved.isNotBlank()) {
                PookieApi.activeSessionCookie = saved
            }
        }
    }

    LaunchedEffect(Unit) {
        loadHome()
    }

    BackHandler(enabled = selectedMedia != null || activeTab != AppTab.HOME) {
        if (selectedMedia != null) {
            selectedMedia = null
        } else {
            activeTab = AppTab.HOME
        }
    }

    Box(
        modifier = Modifier
            .fillMaxSize()
            .background(palette.skyBrush),
    ) {
        Box(
            modifier = Modifier
                .fillMaxSize()
                .statusBarsPadding(),
        ) {
            val detail = selectedMedia
            if (detail != null) {
                DetailScreen(
                    initialItem = detail,
                    onBack = { selectedMedia = null },
                    onOpenMedia = { selectedMedia = it },
                )
            } else {
                when (activeTab) {
                    AppTab.HOME -> HomeScreen(
                        sections = homeSections,
                        loading = loadingHome,
                        errorOffline = offlineHome,
                        onRetry = { loadHome() },
                        onOpenDownloads = { activeTab = AppTab.DOWNLOADS },
                        onSelectGenre = { g ->
                            selectedGenre = g
                            activeTab = AppTab.SEARCH
                        },
                        onOpenMedia = { selectedMedia = it },
                    )
                    AppTab.SEARCH -> SearchScreen(
                        initialGenre = selectedGenre,
                        onClearGenre = { selectedGenre = "" },
                        onOpenMedia = { selectedMedia = it },
                    )
                    AppTab.DOWNLOADS -> DownloadsScreen()
                    AppTab.LIBRARY -> LibraryScreen(
                        onOpenDownloads = { activeTab = AppTab.DOWNLOADS },
                        onOpenMedia = { selectedMedia = it },
                    )
                    AppTab.PROFILE -> ProfileScreen(isDark = isDark, onToggleTheme = onToggleTheme)
                }
            }

            // Floating Dark Ink Capsule Top Bar (PkM logo + page pill + actions + Fade/Berry toggle)
            TopInkCapsule(
                label = if (selectedMedia != null) {
                    if (selectedMedia?.type == "series") "Series" else "Movie"
                } else {
                    activeTab.label
                },
                isDark = isDark,
                onToggleTheme = onToggleTheme,
                onBrandClick = {
                    selectedMedia = null
                    activeTab = AppTab.HOME
                },
                onBackClick = if (selectedMedia != null) {
                    { selectedMedia = null }
                } else {
                    null
                },
                onSearchClick = if (selectedMedia == null && activeTab != AppTab.SEARCH) {
                    { activeTab = AppTab.SEARCH }
                } else {
                    null
                },
                onRefreshClick = if (selectedMedia == null && activeTab == AppTab.HOME) {
                    { loadHome() }
                } else {
                    null
                },
                modifier = Modifier
                    .align(Alignment.TopCenter)
                    .padding(top = 12.dp),
            )

            // Floating Dark Ink Capsule Bottom Navigation Dock
            BottomInkDock(
                activeTab = activeTab,
                onSelect = { tab ->
                    selectedMedia = null
                    activeTab = tab
                },
                modifier = Modifier
                    .align(Alignment.BottomCenter)
                    .navigationBarsPadding()
                    .padding(bottom = 16.dp),
            )
        }
    }
}
