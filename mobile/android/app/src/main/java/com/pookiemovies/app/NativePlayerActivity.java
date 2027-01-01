package com.pookiemovies.app;

import android.app.PictureInPictureParams;
import android.content.res.Configuration;
import android.graphics.Color;
import android.graphics.Typeface;
import android.graphics.drawable.GradientDrawable;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.text.TextUtils;
import android.util.Rational;
import android.util.TypedValue;
import android.view.Gravity;
import android.view.View;
import android.view.WindowManager;
import android.widget.FrameLayout;
import android.widget.LinearLayout;
import android.widget.TextView;
import androidx.annotation.OptIn;
import androidx.appcompat.app.AppCompatActivity;
import androidx.core.view.WindowCompat;
import androidx.core.view.WindowInsetsCompat;
import androidx.core.view.WindowInsetsControllerCompat;
import androidx.media3.common.C;
import androidx.media3.common.MediaItem;
import androidx.media3.common.MimeTypes;
import androidx.media3.common.PlaybackParameters;
import androidx.media3.common.util.UnstableApi;
import androidx.media3.exoplayer.ExoPlayer;
import androidx.media3.ui.PlayerView;
import java.util.ArrayList;
import java.util.List;

/**
 * Hardware-accelerated fullscreen Media3 / ExoPlayer activity for PookieMovies APK.
 * Plays both live HTTPS streams and offline local file:// / content:// videos,
 * loads external .srt/.vtt subtitles, cycles playback speed, and supports PiP.
 */
public class NativePlayerActivity extends AppCompatActivity {
    public static final String EXTRA_URL = "extra_url";
    public static final String EXTRA_TITLE = "extra_title";
    public static final String EXTRA_SUB_URLS = "extra_sub_urls";
    public static final String EXTRA_SUB_LANGS = "extra_sub_langs";

    private ExoPlayer player;
    private PlayerView playerView;
    private LinearLayout topBar;
    private float currentSpeed = 1.0f;

    @OptIn(markerClass = UnstableApi.class)
    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
        hideSystemBars();

        String streamUrl = getIntent().getStringExtra(EXTRA_URL);
        if (streamUrl == null || streamUrl.isEmpty()) {
            finish();
            return;
        }
        String title = getIntent().getStringExtra(EXTRA_TITLE);
        if (title == null || title.isEmpty()) title = "PookieMovies";
        ArrayList<String> subUrls = getIntent().getStringArrayListExtra(EXTRA_SUB_URLS);
        ArrayList<String> subLangs = getIntent().getStringArrayListExtra(EXTRA_SUB_LANGS);

        FrameLayout root = new FrameLayout(this);
        root.setBackgroundColor(Color.BLACK);

        playerView = new PlayerView(this);
        playerView.setLayoutParams(new FrameLayout.LayoutParams(
            FrameLayout.LayoutParams.MATCH_PARENT,
            FrameLayout.LayoutParams.MATCH_PARENT
        ));
        playerView.setUseController(true);
        playerView.setShowSubtitleButton(true);
        playerView.setShowBuffering(PlayerView.SHOW_BUFFERING_WHEN_PLAYING);
        root.addView(playerView);

        // Compact floating PookieM top bar
        topBar = new LinearLayout(this);
        topBar.setOrientation(LinearLayout.HORIZONTAL);
        topBar.setGravity(Gravity.CENTER_VERTICAL);
        int padH = dp(14);
        int padV = dp(10);
        topBar.setPadding(padH, padV, padH, padV);
        GradientDrawable barBg = new GradientDrawable(
            GradientDrawable.Orientation.TOP_BOTTOM,
            new int[] { Color.parseColor("#CC1B0A12"), Color.TRANSPARENT }
        );
        topBar.setBackground(barBg);

        TextView backBtn = makePillButton("←");
        backBtn.setOnClickListener(v -> finish());
        topBar.addView(backBtn);

        TextView titleView = new TextView(this);
        titleView.setText(title);
        titleView.setTextColor(Color.WHITE);
        titleView.setTextSize(TypedValue.COMPLEX_UNIT_SP, 15);
        titleView.setTypeface(null, Typeface.BOLD);
        titleView.setSingleLine(true);
        titleView.setEllipsize(TextUtils.TruncateAt.END);
        LinearLayout.LayoutParams titleLp = new LinearLayout.LayoutParams(
            0, LinearLayout.LayoutParams.WRAP_CONTENT, 1f
        );
        titleLp.setMargins(dp(12), 0, dp(10), 0);
        titleView.setLayoutParams(titleLp);
        topBar.addView(titleView);

        TextView speedBtn = makePillButton("1.0x");
        speedBtn.setOnClickListener(v -> {
            if (currentSpeed == 1.0f) currentSpeed = 1.25f;
            else if (currentSpeed == 1.25f) currentSpeed = 1.5f;
            else if (currentSpeed == 1.5f) currentSpeed = 2.0f;
            else currentSpeed = 1.0f;
            speedBtn.setText(currentSpeed + "x");
            if (player != null) {
                player.setPlaybackParameters(new PlaybackParameters(currentSpeed));
            }
        });
        topBar.addView(speedBtn);

        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            TextView pipBtn = makePillButton("PiP");
            LinearLayout.LayoutParams pipLp = new LinearLayout.LayoutParams(
                LinearLayout.LayoutParams.WRAP_CONTENT,
                LinearLayout.LayoutParams.WRAP_CONTENT
            );
            pipLp.setMargins(dp(8), 0, 0, 0);
            pipBtn.setLayoutParams(pipLp);
            pipBtn.setOnClickListener(v -> enterPipIfPossible());
            topBar.addView(pipBtn);
        }

        FrameLayout.LayoutParams topLp = new FrameLayout.LayoutParams(
            FrameLayout.LayoutParams.MATCH_PARENT,
            FrameLayout.LayoutParams.WRAP_CONTENT,
            Gravity.TOP
        );
        root.addView(topBar, topLp);
        setContentView(root);

        playerView.setControllerVisibilityListener((PlayerView.ControllerVisibilityListener) visibility -> {
            if (topBar != null) topBar.setVisibility(visibility);
        });

        player = new ExoPlayer.Builder(this).build();
        List<MediaItem.SubtitleConfiguration> subs = new ArrayList<>();
        if (subUrls != null) {
            for (int i = 0; i < subUrls.size(); i++) {
                String sUrl = subUrls.get(i);
                if (sUrl == null || sUrl.isEmpty()) continue;
                String lang = (subLangs != null && i < subLangs.size() && subLangs.get(i) != null)
                    ? subLangs.get(i)
                    : "en";
                String mime = sUrl.toLowerCase().contains(".vtt")
                    ? MimeTypes.TEXT_VTT
                    : MimeTypes.APPLICATION_SUBRIP;
                subs.add(new MediaItem.SubtitleConfiguration.Builder(Uri.parse(sUrl))
                    .setMimeType(mime)
                    .setLanguage(lang)
                    .setLabel(lang)
                    .setSelectionFlags(i == 0 ? C.SELECTION_FLAG_DEFAULT : 0)
                    .build());
            }
        }

        MediaItem mediaItem = new MediaItem.Builder()
            .setUri(Uri.parse(streamUrl))
            .setSubtitleConfigurations(subs)
            .build();
        player.setMediaItem(mediaItem);
        player.prepare();
        player.setPlayWhenReady(true);
        playerView.setPlayer(player);
    }

    private TextView makePillButton(String text) {
        TextView btn = new TextView(this);
        btn.setText(text);
        btn.setTextColor(Color.WHITE);
        btn.setTextSize(TypedValue.COMPLEX_UNIT_SP, 12);
        btn.setTypeface(null, Typeface.BOLD);
        btn.setPadding(dp(13), dp(7), dp(13), dp(7));
        GradientDrawable bg = new GradientDrawable();
        bg.setCornerRadius(dp(99));
        bg.setColor(Color.parseColor("#66FF4D7C"));
        bg.setStroke(dp(1), Color.parseColor("#66FFFFFF"));
        btn.setBackground(bg);
        return btn;
    }

    private int dp(int v) {
        return (int) TypedValue.applyDimension(
            TypedValue.COMPLEX_UNIT_DIP, v, getResources().getDisplayMetrics()
        );
    }

    private void hideSystemBars() {
        WindowCompat.setDecorFitsSystemWindows(getWindow(), false);
        WindowInsetsControllerCompat controller =
            WindowCompat.getInsetsController(getWindow(), getWindow().getDecorView());
        if (controller != null) {
            controller.hide(WindowInsetsCompat.Type.systemBars());
            controller.setSystemBarsBehavior(
                WindowInsetsControllerCompat.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE
            );
        }
    }

    private void enterPipIfPossible() {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            try {
                PictureInPictureParams params = new PictureInPictureParams.Builder()
                    .setAspectRatio(new Rational(16, 9))
                    .build();
                enterPictureInPictureMode(params);
            } catch (Exception ignored) { }
        }
    }

    @Override
    protected void onUserLeaveHint() {
        super.onUserLeaveHint();
        if (player != null && player.isPlaying()) {
            enterPipIfPossible();
        }
    }

    @Override
    public void onPictureInPictureModeChanged(boolean isInPictureInPictureMode, Configuration newConfig) {
        super.onPictureInPictureModeChanged(isInPictureInPictureMode, newConfig);
        if (topBar != null) topBar.setVisibility(isInPictureInPictureMode ? View.GONE : View.VISIBLE);
        if (playerView != null) playerView.setUseController(!isInPictureInPictureMode);
    }

    @Override
    protected void onPause() {
        super.onPause();
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.N || !isInPictureInPictureMode()) {
            if (player != null) player.pause();
        }
    }

    @Override
    protected void onDestroy() {
        if (player != null) {
            player.release();
            player = null;
        }
        super.onDestroy();
    }
}
