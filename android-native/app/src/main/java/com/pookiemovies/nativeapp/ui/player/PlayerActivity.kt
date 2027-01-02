package com.pookiemovies.nativeapp.ui.player

import android.app.PictureInPictureParams
import android.content.Context
import android.content.Intent
import android.content.res.Configuration
import android.media.AudioManager
import android.net.Uri
import android.os.Build
import android.os.Bundle
import android.util.Rational
import android.view.WindowManager
import androidx.activity.ComponentActivity
import androidx.activity.compose.setContent
import androidx.annotation.OptIn
import androidx.compose.animation.AnimatedVisibility
import androidx.compose.animation.fadeIn
import androidx.compose.animation.fadeOut
import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.gestures.detectTapGestures
import androidx.compose.foundation.gestures.detectVerticalDragGestures
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.rounded.ArrowBack
import androidx.compose.material.icons.rounded.Audiotrack
import androidx.compose.material.icons.rounded.Brightness6
import androidx.compose.material.icons.rounded.ClosedCaption
import androidx.compose.material.icons.rounded.Forward10
import androidx.compose.material.icons.rounded.Pause
import androidx.compose.material.icons.rounded.PictureInPictureAlt
import androidx.compose.material.icons.rounded.PlayArrow
import androidx.compose.material.icons.rounded.Replay10
import androidx.compose.material.icons.rounded.VolumeUp
import androidx.compose.material3.CircularProgressIndicator
import androidx.compose.material3.Icon
import androidx.compose.material3.Slider
import androidx.compose.material3.SliderDefaults
import androidx.compose.material3.Text
import androidx.compose.runtime.DisposableEffect
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableFloatStateOf
import androidx.compose.runtime.mutableLongStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.input.pointer.pointerInput
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.compose.ui.viewinterop.AndroidView
import androidx.core.view.WindowCompat
import androidx.core.view.WindowInsetsCompat
import androidx.core.view.WindowInsetsControllerCompat
import androidx.media3.common.C
import androidx.media3.common.MediaItem
import androidx.media3.common.MimeTypes
import androidx.media3.common.PlaybackParameters
import androidx.media3.common.Player
import androidx.media3.common.TrackSelectionOverride
import androidx.media3.common.Tracks
import androidx.media3.common.util.UnstableApi
import androidx.media3.exoplayer.ExoPlayer
import androidx.media3.ui.PlayerView
import com.pookiemovies.nativeapp.data.AppPreferences
import com.pookiemovies.nativeapp.data.ContinueWatchingEntry
import com.pookiemovies.nativeapp.data.FormatParser
import com.pookiemovies.nativeapp.ui.theme.MonoFont
import com.pookiemovies.nativeapp.ui.theme.SansFont
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.delay
import kotlinx.coroutines.launch

/**
 * Custom PookieM fullscreen hardware-accelerated video player (AndroidX Media3 / ExoPlayer).
 * Features:
 * - Custom rose-accented Ink overlay (replaces stock ExoPlayer chrome)
 * - Tap to show/hide, double-tap left/right to seek ±10s
 * - Vertical drag left = brightness, right = volume with live HUD indicator
 * - External .srt/.vtt subtitle toggle, speed cycle (1x–2x), native Android PiP
 */
class PlayerActivity : ComponentActivity() {

    private var player: ExoPlayer? = null
    private var inPipMode by mutableStateOf(false)
    private var progressEntryBase: ContinueWatchingEntry? = null

    companion object {
        private const val EXTRA_URL = "extra_url"
        private const val EXTRA_TITLE = "extra_title"
        private const val EXTRA_SUB_URLS = "extra_sub_urls"
        private const val EXTRA_SUB_LANGS = "extra_sub_langs"
        private const val EXTRA_MEDIA_ID = "extra_media_id"
        private const val EXTRA_MEDIA_TYPE = "extra_media_type"
        private const val EXTRA_POSTER = "extra_poster"
        private const val EXTRA_BACKDROP = "extra_backdrop"
        private const val EXTRA_START_MS = "extra_start_ms"

        fun createIntent(
            context: Context,
            url: String,
            title: String,
            subUrls: ArrayList<String> = arrayListOf(),
            subLangs: ArrayList<String> = arrayListOf(),
            mediaId: String = "",
            mediaType: String = "movie",
            posterUrl: String = "",
            backdropUrl: String = "",
            startMs: Long = 0L,
        ): Intent = Intent(context, PlayerActivity::class.java).apply {
            putExtra(EXTRA_URL, url)
            putExtra(EXTRA_TITLE, title)
            putStringArrayListExtra(EXTRA_SUB_URLS, subUrls)
            putStringArrayListExtra(EXTRA_SUB_LANGS, subLangs)
            putExtra(EXTRA_MEDIA_ID, mediaId)
            putExtra(EXTRA_MEDIA_TYPE, mediaType)
            putExtra(EXTRA_POSTER, posterUrl)
            putExtra(EXTRA_BACKDROP, backdropUrl)
            putExtra(EXTRA_START_MS, startMs)
        }
    }

    @OptIn(UnstableApi::class)
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        window.addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON)
        hideSystemBars()

        val streamUrl = intent.getStringExtra(EXTRA_URL).orEmpty()
        val title = intent.getStringExtra(EXTRA_TITLE).orEmpty().ifBlank { "PookieMovies" }
        val subUrls = intent.getStringArrayListExtra(EXTRA_SUB_URLS) ?: arrayListOf()
        val subLangs = intent.getStringArrayListExtra(EXTRA_SUB_LANGS) ?: arrayListOf()
        val mediaId = intent.getStringExtra(EXTRA_MEDIA_ID).orEmpty()
        val mediaType = intent.getStringExtra(EXTRA_MEDIA_TYPE).orEmpty().ifBlank { "movie" }
        val posterUrl = intent.getStringExtra(EXTRA_POSTER).orEmpty()
        val backdropUrl = intent.getStringExtra(EXTRA_BACKDROP).orEmpty()
        val startMs = intent.getLongExtra(EXTRA_START_MS, 0L)
        if (mediaId.isNotBlank()) {
            progressEntryBase = ContinueWatchingEntry(
                mediaId = mediaId,
                type = mediaType,
                title = title,
                posterUrl = posterUrl,
                backdropUrl = backdropUrl,
                streamUrl = streamUrl,
            )
        }
        val audioManager = getSystemService(Context.AUDIO_SERVICE) as AudioManager
        val maxVol = audioManager.getStreamMaxVolume(AudioManager.STREAM_MUSIC).coerceAtLeast(1)

        val exo = ExoPlayer.Builder(this).build().apply {
            val subtitleConfigs = subUrls.mapIndexed { idx, sUrl ->
                val mime = if (sUrl.lowercase().contains(".vtt")) {
                    MimeTypes.TEXT_VTT
                } else {
                    MimeTypes.APPLICATION_SUBRIP
                }
                MediaItem.SubtitleConfiguration.Builder(Uri.parse(sUrl))
                    .setMimeType(mime)
                    .setLanguage(subLangs.getOrNull(idx) ?: "en")
                    .setLabel(subLangs.getOrNull(idx) ?: "Subtitle ${idx + 1}")
                    .setSelectionFlags(if (idx == 0) C.SELECTION_FLAG_DEFAULT else 0)
                    .build()
            }

            val mediaItem = MediaItem.Builder()
                .setUri(Uri.parse(streamUrl))
                .setSubtitleConfigurations(subtitleConfigs)
                .build()

            setMediaItem(mediaItem)
            if (startMs > 5_000L) seekTo(startMs)
            prepare()
            playWhenReady = true
        }
        player = exo

        setContent {
            var controlsVisible by remember { mutableStateOf(true) }
            var isPlaying by remember { mutableStateOf(true) }
            var isBuffering by remember { mutableStateOf(true) }
            var positionMs by remember { mutableLongStateOf(startMs) }
            var durationMs by remember { mutableLongStateOf(0L) }
            var speed by remember { mutableFloatStateOf(1f) }
            var subsEnabled by remember { mutableStateOf(subUrls.isNotEmpty()) }
            var audioGroups by remember { mutableStateOf<List<Tracks.Group>>(emptyList()) }
            var selectedAudioIdx by remember { mutableStateOf(0) }
            var hudText by remember { mutableStateOf<String?>(null) }
            var hudIsVolume by remember { mutableStateOf(false) }

            DisposableEffect(exo) {
                val listener = object : Player.Listener {
                    override fun onIsPlayingChanged(playing: Boolean) {
                        isPlaying = playing
                    }
                    override fun onPlaybackStateChanged(state: Int) {
                        isBuffering = state == Player.STATE_BUFFERING
                    }
                    override fun onTracksChanged(tracks: Tracks) {
                        audioGroups = tracks.groups.filter { it.type == C.TRACK_TYPE_AUDIO && it.length > 0 }
                    }
                }
                exo.addListener(listener)
                onDispose {
                    saveCurrentProgress()
                    exo.removeListener(listener)
                    exo.release()
                }
            }

            LaunchedEffect(exo) {
                var ticks = 0
                while (true) {
                    positionMs = exo.currentPosition.coerceAtLeast(0L)
                    durationMs = exo.duration.coerceAtLeast(0L)
                    ticks += 1
                    if (ticks % 10 == 0 && exo.isPlaying) {
                        saveCurrentProgress()
                    }
                    delay(400)
                }
            }

            LaunchedEffect(controlsVisible, isPlaying) {
                if (controlsVisible && isPlaying) {
                    delay(3600)
                    controlsVisible = false
                }
            }

            LaunchedEffect(hudText) {
                if (hudText != null) {
                    delay(900)
                    hudText = null
                }
            }

            Box(
                modifier = Modifier
                    .fillMaxSize()
                    .background(Color.Black),
            ) {
                AndroidView(
                    factory = { ctx ->
                        PlayerView(ctx).apply {
                            this.player = exo
                            useController = false
                        }
                    },
                    modifier = Modifier.fillMaxSize(),
                )

                // Gesture layer: tap toggle, double-tap seek ±10s, vertical swipe brightness/volume
                Box(
                    modifier = Modifier
                        .fillMaxSize()
                        .pointerInput(Unit) {
                            detectTapGestures(
                                onTap = { controlsVisible = !controlsVisible },
                                onDoubleTap = { offset ->
                                    val delta = if (offset.x < size.width / 2f) -10_000L else 10_000L
                                    exo.seekTo((exo.currentPosition + delta).coerceAtLeast(0L))
                                    hudIsVolume = false
                                    hudText = if (delta < 0) "-10s" else "+10s"
                                },
                            )
                        }
                        .pointerInput(Unit) {
                            detectVerticalDragGestures { change, dragAmount ->
                                change.consume()
                                val pctDelta = -dragAmount / size.height.coerceAtLeast(1)
                                if (change.position.x < size.width / 2f) {
                                    val lp = window.attributes
                                    val cur = if (lp.screenBrightness < 0f) 0.5f else lp.screenBrightness
                                    val next = (cur + pctDelta * 1.4f).coerceIn(0.05f, 1f)
                                    lp.screenBrightness = next
                                    window.attributes = lp
                                    hudIsVolume = false
                                    hudText = "${(next * 100).toInt()}%"
                                } else {
                                    val cur = audioManager.getStreamVolume(AudioManager.STREAM_MUSIC)
                                    val next = (cur + pctDelta * maxVol * 1.3f).toInt().coerceIn(0, maxVol)
                                    audioManager.setStreamVolume(AudioManager.STREAM_MUSIC, next, 0)
                                    hudIsVolume = true
                                    hudText = "${(next * 100 / maxVol)}%"
                                }
                            }
                        },
                )

                if (isBuffering && !inPipMode) {
                    CircularProgressIndicator(
                        color = Color(0xFFFF4D7C),
                        strokeWidth = 3.dp,
                        modifier = Modifier.align(Alignment.Center),
                    )
                }

                // Swipe / Seek HUD pill
                if (hudText != null && !inPipMode) {
                    Row(
                        modifier = Modifier
                            .align(Alignment.Center)
                            .clip(RoundedCornerShape(14.dp))
                            .background(Color(0xCC1B0A12))
                            .padding(horizontal = 16.dp, vertical = 10.dp),
                        verticalAlignment = Alignment.CenterVertically,
                        horizontalArrangement = Arrangement.spacedBy(8.dp),
                    ) {
                        Icon(
                            imageVector = if (hudIsVolume) Icons.Rounded.VolumeUp else Icons.Rounded.Brightness6,
                            contentDescription = null,
                            tint = Color(0xFFFF4D7C),
                            modifier = Modifier.size(18.dp),
                        )
                        Text(
                            text = hudText.orEmpty(),
                            fontFamily = MonoFont,
                            color = Color.White,
                            fontSize = 14.sp,
                            fontWeight = FontWeight.Bold,
                        )
                    }
                }

                AnimatedVisibility(
                    visible = controlsVisible && !inPipMode,
                    enter = fadeIn(),
                    exit = fadeOut(),
                ) {
                    Box(modifier = Modifier.fillMaxSize()) {
                        // Top gradient + bar
                        Row(
                            modifier = Modifier
                                .fillMaxWidth()
                                .align(Alignment.TopCenter)
                                .background(
                                    Brush.verticalGradient(
                                        listOf(Color(0xCC1B0A12), Color.Transparent),
                                    )
                                )
                                .padding(horizontal = 18.dp, vertical = 14.dp),
                            verticalAlignment = Alignment.CenterVertically,
                            horizontalArrangement = Arrangement.spacedBy(10.dp),
                        ) {
                            Box(
                                modifier = Modifier
                                    .size(38.dp)
                                    .clip(CircleShape)
                                    .background(Color(0x44FFFFFF))
                                    .clickable { finish() },
                                contentAlignment = Alignment.Center,
                            ) {
                                Icon(Icons.Rounded.ArrowBack, "Back", tint = Color.White)
                            }
                            Text(
                                text = title,
                                fontFamily = SansFont,
                                color = Color.White,
                                fontSize = 16.sp,
                                fontWeight = FontWeight.Bold,
                                maxLines = 1,
                                overflow = TextOverflow.Ellipsis,
                                modifier = Modifier.weight(1f),
                            )
                            if (audioGroups.size > 1) {
                                Box(
                                    modifier = Modifier
                                        .clip(CircleShape)
                                        .background(Color(0x33FFFFFF))
                                        .clickable {
                                            selectedAudioIdx = (selectedAudioIdx + 1) % audioGroups.size
                                            val grp = audioGroups[selectedAudioIdx]
                                            exo.trackSelectionParameters = exo.trackSelectionParameters
                                                .buildUpon()
                                                .setOverrideForType(TrackSelectionOverride(grp.mediaTrackGroup, 0))
                                                .build()
                                            val lang = grp.getTrackFormat(0).language ?: "Track ${selectedAudioIdx + 1}"
                                            hudIsVolume = true
                                            hudText = "Audio: ${lang.uppercase()}"
                                        }
                                        .padding(horizontal = 10.dp, vertical = 6.dp),
                                ) {
                                    Icon(Icons.Rounded.Audiotrack, "Audio track", tint = Color.White, modifier = Modifier.size(18.dp))
                                }
                            }
                            if (subUrls.isNotEmpty()) {
                                Box(
                                    modifier = Modifier
                                        .clip(CircleShape)
                                        .background(if (subsEnabled) Color(0xFFFF4D7C) else Color(0x33FFFFFF))
                                        .clickable {
                                            subsEnabled = !subsEnabled
                                            exo.trackSelectionParameters = exo.trackSelectionParameters
                                                .buildUpon()
                                                .setTrackTypeDisabled(C.TRACK_TYPE_TEXT, !subsEnabled)
                                                .build()
                                        }
                                        .padding(horizontal = 10.dp, vertical = 6.dp),
                                ) {
                                    Icon(
                                        Icons.Rounded.ClosedCaption,
                                        "Subtitles",
                                        tint = Color.White,
                                        modifier = Modifier.size(18.dp),
                                    )
                                }
                            }
                            Box(
                                modifier = Modifier
                                    .clip(CircleShape)
                                    .background(Color(0x33FFFFFF))
                                    .clickable {
                                        speed = when (speed) {
                                            1f -> 1.25f
                                            1.25f -> 1.5f
                                            1.5f -> 2f
                                            else -> 1f
                                        }
                                        exo.playbackParameters = PlaybackParameters(speed)
                                    }
                                    .padding(horizontal = 12.dp, vertical = 6.dp),
                            ) {
                                Text(
                                    text = "${speed}x",
                                    fontFamily = MonoFont,
                                    color = Color.White,
                                    fontSize = 12.sp,
                                    fontWeight = FontWeight.Bold,
                                )
                            }
                            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
                                Box(
                                    modifier = Modifier
                                        .size(36.dp)
                                        .clip(CircleShape)
                                        .background(Color(0x33FFFFFF))
                                        .clickable { enterPipIfPossible() },
                                    contentAlignment = Alignment.Center,
                                ) {
                                    Icon(
                                        Icons.Rounded.PictureInPictureAlt,
                                        "Picture in Picture",
                                        tint = Color.White,
                                        modifier = Modifier.size(18.dp),
                                    )
                                }
                            }
                        }

                        // Center Play/Pause + ±10s controls
                        Row(
                            modifier = Modifier.align(Alignment.Center),
                            verticalAlignment = Alignment.CenterVertically,
                            horizontalArrangement = Arrangement.spacedBy(28.dp),
                        ) {
                            Box(
                                modifier = Modifier
                                    .size(50.dp)
                                    .clip(CircleShape)
                                    .background(Color(0x661B0A12))
                                    .clickable {
                                        exo.seekTo((exo.currentPosition - 10_000L).coerceAtLeast(0L))
                                    },
                                contentAlignment = Alignment.Center,
                            ) {
                                Icon(Icons.Rounded.Replay10, "Back 10s", tint = Color.White, modifier = Modifier.size(28.dp))
                            }

                            Box(
                                modifier = Modifier
                                    .size(68.dp)
                                    .clip(CircleShape)
                                    .background(Color(0xFFFF4D7C))
                                    .clickable {
                                        if (exo.isPlaying) exo.pause() else exo.play()
                                    },
                                contentAlignment = Alignment.Center,
                            ) {
                                Icon(
                                    imageVector = if (isPlaying) Icons.Rounded.Pause else Icons.Rounded.PlayArrow,
                                    contentDescription = if (isPlaying) "Pause" else "Play",
                                    tint = Color.White,
                                    modifier = Modifier.size(38.dp),
                                )
                            }

                            Box(
                                modifier = Modifier
                                    .size(50.dp)
                                    .clip(CircleShape)
                                    .background(Color(0x661B0A12))
                                    .clickable {
                                        val next = exo.currentPosition + 10_000L
                                        exo.seekTo(if (durationMs > 0) next.coerceAtMost(durationMs) else next)
                                    },
                                contentAlignment = Alignment.Center,
                            ) {
                                Icon(Icons.Rounded.Forward10, "Forward 10s", tint = Color.White, modifier = Modifier.size(28.dp))
                            }
                        }

                        // Bottom gradient + hot-pink seekbar
                        Column(
                            modifier = Modifier
                                .fillMaxWidth()
                                .align(Alignment.BottomCenter)
                                .background(
                                    Brush.verticalGradient(
                                        listOf(Color.Transparent, Color(0xD81B0A12)),
                                    )
                                )
                                .padding(horizontal = 20.dp, vertical = 14.dp),
                        ) {
                            Slider(
                                value = if (durationMs > 0) (positionMs.toFloat() / durationMs.toFloat()).coerceIn(0f, 1f) else 0f,
                                onValueChange = { frac ->
                                    if (durationMs > 0) exo.seekTo((frac * durationMs).toLong())
                                },
                                colors = SliderDefaults.colors(
                                    thumbColor = Color(0xFFFF4D7C),
                                    activeTrackColor = Color(0xFFFF4D7C),
                                    inactiveTrackColor = Color(0x44FFFFFF),
                                ),
                                modifier = Modifier.fillMaxWidth(),
                            )
                            Row(
                                modifier = Modifier.fillMaxWidth(),
                                horizontalArrangement = Arrangement.SpaceBetween,
                            ) {
                                Text(
                                    text = FormatParser.formatMs(positionMs),
                                    fontFamily = MonoFont,
                                    color = Color(0xFFFFFAFC),
                                    fontSize = 11.sp,
                                    fontWeight = FontWeight.Bold,
                                )
                                Text(
                                    text = FormatParser.formatMs(durationMs),
                                    fontFamily = MonoFont,
                                    color = Color(0xBBFFE4EF),
                                    fontSize = 11.sp,
                                )
                            }
                        }
                    }
                }
            }
        }
    }

    private fun hideSystemBars() {
        WindowCompat.setDecorFitsSystemWindows(window, false)
        WindowInsetsControllerCompat(window, window.decorView).apply {
            hide(WindowInsetsCompat.Type.systemBars())
            systemBarsBehavior = WindowInsetsControllerCompat.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE
        }
    }

    private fun enterPipIfPossible() {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            runCatching {
                val params = PictureInPictureParams.Builder()
                    .setAspectRatio(Rational(16, 9))
                    .build()
                enterPictureInPictureMode(params)
            }
        }
    }

    override fun onUserLeaveHint() {
        super.onUserLeaveHint()
        if (player?.isPlaying == true) enterPipIfPossible()
    }

    override fun onPictureInPictureModeChanged(
        isInPictureInPictureMode: Boolean,
        newConfig: Configuration,
    ) {
        super.onPictureInPictureModeChanged(isInPictureInPictureMode, newConfig)
        inPipMode = isInPictureInPictureMode
    }

    private fun saveCurrentProgress() {
        val base = progressEntryBase ?: return
        val exo = player ?: return
        val pos = exo.currentPosition.coerceAtLeast(0L)
        val dur = exo.duration.coerceAtLeast(0L)
        if (pos < 5_000L) return
        val appCtx = applicationContext
        CoroutineScope(Dispatchers.IO).launch {
            AppPreferences.saveProgress(appCtx, base.copy(positionMs = pos, durationMs = dur))
        }
    }

    override fun onPause() {
        saveCurrentProgress()
        super.onPause()
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.N || !isInPictureInPictureMode) {
            player?.pause()
        }
    }

    override fun onDestroy() {
        saveCurrentProgress()
        player?.release()
        player = null
        super.onDestroy()
    }
}
