# PookieMovies (PookieM)

A sleek, full-stack **Next.js 14** streaming web app with built-in API routes, Watch Together rooms, an in-app download manager, TMDB metadata integration, and PWA support (ready to wrap into an Android APK).

## Features

* **OTT-Style Discovery UI:** Tactile blush-silk aesthetic with hero carousel, curated rows (`Top 10`, `Trending`, `New Movies`), genre/mood deck, search, and paginated browse.
* **Custom Player (`movi-player`):** WebAssembly-backed playback with codec detection (`HEVC`/HDR/`DV`/`DS4K`/`SDR` filename tags), subtitle support, and buffering controls.
* **Watch Together Rooms:** Real-time synced viewing with PeerJS P2P, optional Upstash Redis cloud relay fallback, and voice support.
* **In-App Downloads Manager:** Authenticated streaming download proxy with parallel Range chunking and Blob memory optimization.
* **Auth & Profiles:** Email OTP (Resend / Gmail SMTP), Google Sign-In, watchlists, and continue-watching history backed by MongoDB.
* **Security Hardened:** Server-only API keys & addon URLs, `AUTH_SECRET` fail-closed sessions, OTP attempt/rate limiting, party room caps, download caps, and HTTP security headers.

## Project Structure

```text
PookieMovies/
├── public/               # Static assets, logo, PWA manifest.json, /movi WASM player
├── src/
│   ├── app/
│   │   ├── api/          # Server routes (auth, profile, party, download, stremio, tmdb, trailer)
│   │   ├── movie/[id]/   # Title details & file selection
│   │   ├── player/[id]/  # Video player page
│   │   └── onboarding/   # Onboarding experience
│   ├── components/       # UI components (Hero, MovieCard, DownloadsView, Profile, etc.)
│   ├── context/          # AuthContext, RoomContext, DownloadContext
│   ├── hooks/            # Custom React hooks
│   ├── lib/              # Server/client helpers (auth, mongo, tmdb, codec, relay)
│   └── types/            # TypeScript definitions
├── .env.example          # Environment variable template (no secrets included)
├── next.config.js        # Security headers & WASM immutable cache rules
├── package.json
└── vercel.json
```

## Getting Started

### 1. Install Dependencies

```bash
npm install
```

### 2. Configure Environment Variables

Copy `.env.example` to `.env.local` and fill in your own values:

```bash
cp .env.example .env.local
```

All sensitive keys and addon URLs must stay **server-side only** (do not prefix them with `NEXT_PUBLIC_`).

### 3. Run Locally

```bash
npm run dev      # Development server at http://localhost:3000
npm run build    # Production build
npm start        # Serve production build
```

## Deployment & Android APK

1. **Web App (Vercel):** Connect this repo to Vercel, configure the variables from `.env.example` in Project Settings → Environment Variables, and deploy.
2. **Android APK (`mobile/` — Capacitor 6):**
   * The Android wrapper lives in `mobile/` so Vercel stays pure Next.js with zero extra build overhead.
   * It loads `https://pookiemovies.vercel.app` over HTTPS (`usesCleartextTraffic="false"`), includes custom **PkM** launcher/splash icons, back-button history navigation, Picture-in-Picture support, and an offline retry screen.
   * **Automated GitHub Actions build:**
     * Go to **Actions → Build Android APK → Run workflow** to build and download `PookieMovies-apk` directly from GitHub.
     * Push a version tag (e.g., `git tag v1.0.0 && git push origin v1.0.0`) to automatically attach `PookieMovies.apk` to a **GitHub Release**.
     * Optional release signing: add `ANDROID_KEYSTORE_BASE64`, `ANDROID_KEYSTORE_PASSWORD`, `ANDROID_KEY_ALIAS`, and `ANDROID_KEY_PASSWORD` under **Settings → Secrets and variables → Actions** (without them, the workflow outputs a debug-signed APK).
   * **Regenerate icons:** Replace `public/pkm-logo.png` and run `python3 mobile/scripts/gen_icons.py`.

## Project Note on Google Sign-In in WebView

Android WebView restricts standard Google OAuth popups in embedded apps. Use Email OTP sign-in inside the APK, or configure a native Google Sign-In plugin / Chrome Custom Tab flow if you want native Google login inside Android.

## License

Released under the [MIT License](LICENSE).
