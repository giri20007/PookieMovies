<div align="center">

  <a href="https://pookiemovies.vercel.app/">
    <img src="docs/assets/banner.svg" alt="PookieMovies Official Banner" width="100%" />
  </a>

  <br />

  <p>
    <a href="https://pookiemovies.vercel.app/">
      <img src="https://img.shields.io/badge/LIVE_WEB_APP-pookiemovies.vercel.app-ff4d7c?style=for-the-badge&logo=vercel&logoColor=white" alt="Live Web App" />
    </a>
    <a href="https://github.com/giri20007/PookieMovies/releases/latest/download/PookieMovies.apk">
      <img src="https://img.shields.io/badge/DOWNLOAD_APK-v1.0.0_(5.2_MB)-1d0b13?style=for-the-badge&logo=android&logoColor=4ade80" alt="Download Android APK" />
    </a>
    <a href="https://github.com/giri20007/PookieMovies/actions/workflows/build-android-apk.yml">
      <img src="https://img.shields.io/github/actions/workflow/status/giri20007/PookieMovies/build-android-apk.yml?style=for-the-badge&logo=githubactions&logoColor=white&label=APK_BUILD" alt="APK Build Status" />
    </a>
  </p>

  <p>
    <img src="https://img.shields.io/badge/Next.js-14-000000?style=flat-square&logo=next.js&logoColor=white" alt="Next.js 14" />
    <img src="https://img.shields.io/badge/TypeScript-5.4-3178C6?style=flat-square&logo=typescript&logoColor=white" alt="TypeScript" />
    <img src="https://img.shields.io/badge/Tailwind_CSS-3.4-06B6D4?style=flat-square&logo=tailwindcss&logoColor=white" alt="Tailwind CSS" />
    <img src="https://img.shields.io/badge/Capacitor-6-119EFF?style=flat-square&logo=capacitor&logoColor=white" alt="Capacitor 6" />
    <img src="https://img.shields.io/badge/MongoDB-Atlas-47A248?style=flat-square&logo=mongodb&logoColor=white" alt="MongoDB" />
    <img src="https://img.shields.io/badge/License-MIT-ff8fb0?style=flat-square" alt="MIT License" />
  </p>

  <p>
    <b>A tactile, blush-silk streaming platform for web &amp; Android — featuring WebAssembly playback, P2P Watch Together rooms, and a 4× parallel downloads manager.</b>
  </p>

  <p>
    <a href="#-live-walkthrough">Live Demo</a> ·
    <a href="#-screenshots">Screenshots</a> ·
    <a href="#-features">Features</a> ·
    <a href="#-architecture">Architecture</a> ·
    <a href="#-android-apk">Android APK</a> ·
    <a href="#-self-hosting">Self-Host</a> ·
    <a href="#-api-reference">API Reference</a>
  </p>

</div>

<img src="docs/assets/highlights.svg" alt="PookieMovies Key Highlights" width="100%" />

<img src="docs/assets/divider.svg" alt="" width="100%" />

## ✨ Live Walkthrough

<div align="center">
  <img src="docs/assets/app-walkthrough.gif" alt="PookieMovies Animated App Walkthrough" width="92%" />
  <br />
  <sub><em>Automated capture from <a href="https://pookiemovies.vercel.app/">pookiemovies.vercel.app</a> — hero carousel, Top 10 &amp; Trending rows, movie details, and onboarding.</em></sub>
</div>

<img src="docs/assets/divider.svg" alt="" width="100%" />

## 📸 Screenshots

### Desktop Experience

<table>
  <tr>
    <td align="center" width="50%">
      <img src="docs/assets/snap-desktop-home.png" alt="Desktop Home Hero" width="100%" />
      <br />
      <sub><b>Featured Hero &amp; Floating Nav</b><br />Blush-silk linen texture, rating pill &amp; quick actions</sub>
    </td>
    <td align="center" width="50%">
      <img src="docs/assets/snap-desktop-rows.png" alt="Desktop Top 10 and Trending Rows" width="100%" />
      <br />
      <sub><b>Top 10 &amp; Trending Carousels</b><br />Deduplicated rows with giant rank numerals &amp; bow mascot</sub>
    </td>
  </tr>
  <tr>
    <td align="center" width="50%">
      <img src="docs/assets/snap-desktop-detail.png" alt="Desktop Movie Detail Page" width="100%" />
      <br />
      <sub><b>Title Detail &amp; File Selector</b><br />Backdrop artwork, metadata chips, trailers &amp; stream files</sub>
    </td>
    <td align="center" width="50%">
      <img src="docs/assets/snap-desktop-onboarding.png" alt="Desktop Onboarding Screen" width="100%" />
      <br />
      <sub><b>Profile Onboarding</b><br />Customize avatar, mascot companion &amp; favorite genres</sub>
    </td>
  </tr>
</table>

### Mobile &amp; Android APK Experience

<div align="center">
  <table>
    <tr>
      <td align="center" width="50%">
        <img src="docs/assets/snap-mobile-home.png" alt="Mobile Home Screen" width="320" />
        <br />
        <sub><b>Mobile Home &amp; Bottom Bar</b><br />Thumb-friendly glass dock &amp; hero carousel</sub>
      </td>
      <td align="center" width="50%">
        <img src="docs/assets/snap-mobile-rows.png" alt="Mobile Top 10 and Trending" width="320" />
        <br />
        <sub><b>Smooth Vertical Discovery</b><br />Top 10, Trending &amp; New Movies rows</sub>
      </td>
    </tr>
  </table>
</div>

<img src="docs/assets/divider.svg" alt="" width="100%" />

## 🚀 Features

<table>
  <tr>
    <td width="50%" valign="top">
      <h3>🎬 Discovery &amp; UI</h3>
      <ul>
        <li>Tactile blush-silk linen aesthetic with floating dark-pill navigation</li>
        <li>Featured hero carousel with TMDB logos, ratings, and instant actions</li>
        <li>Curated <b>Top 10</b>, <b>Trending</b>, <b>New Movies</b>, and <b>Series</b> rows with cross-row deduplication</li>
        <li>Interactive mood deck, paginated browse, search, and watchlists</li>
        <li>Traveling bow mascot companion &amp; personalized onboarding</li>
      </ul>
    </td>
    <td width="50%" valign="top">
      <h3>⚡ WASM Player (<code>movi-player</code>)</h3>
      <ul>
        <li>WebAssembly-accelerated playback served with immutable 1-year edge caching</li>
        <li>Smart codec detection &amp; filename tags (<code>HEVC</code>, <code>DV</code>, <code>HDR</code>, <code>DS4K</code>, <code>SDR</code>)</li>
        <li>Primary + fallback stream addon resolution with subtitle support</li>
        <li>Flicker-free buffering screen showing the brand logo while loading</li>
        <li>Clean error UI &amp; integrated playback settings sheet</li>
      </ul>
    </td>
  </tr>
  <tr>
    <td width="50%" valign="top">
      <h3>💞 Watch Together &amp; Downloads</h3>
      <ul>
        <li>Synchronized Watch Party rooms via <b>PeerJS P2P</b></li>
        <li>Optional <b>Upstash Redis</b> cloud relay fallback for strict NATs</li>
        <li>Low-bandwidth voice chat support inside rooms</li>
        <li>In-app Downloads Manager with authenticated streaming proxy</li>
        <li><b>4× parallel Range chunks</b> &amp; optimized Blob memory assembly</li>
      </ul>
    </td>
    <td width="50%" valign="top">
      <h3>🔒 Auth &amp; Security Hardening</h3>
      <ul>
        <li>Email OTP verification (Resend / Gmail SMTP) + Google Sign-In</li>
        <li>Server-side OTP attempt limits &amp; IP/email rate limiting</li>
        <li><code>AUTH_SECRET</code> fail-closed signed sessions</li>
        <li>All API keys &amp; addon URLs strictly server-side (never exposed to clients)</li>
        <li>Download daily caps, IPv6/redirect checks, Watch Party caps &amp; CSP headers</li>
      </ul>
    </td>
  </tr>
</table>

<img src="docs/assets/divider.svg" alt="" width="100%" />

## 🏗️ Architecture

<div align="center">
  <img src="docs/assets/architecture.svg" alt="PookieMovies System Architecture" width="100%" />
</div>

### Repository Layout

```text
PookieMovies/
├── .github/workflows/
│   ├── build-android-apk.yml     # Automated Capacitor APK build & GitHub Release publishing
│   └── capture-screenshots.yml   # Headless Playwright screenshot & GIF generator
├── docs/assets/                  # Animated SVGs, live screenshots & walkthrough GIF
├── mobile/                       # Isolated Capacitor 6 Android wrapper (does not affect Vercel)
│   ├── android/                  # Native Gradle project, themes, icons & splash screens
│   ├── scripts/gen_icons.py      # Pure-Python PNG icon & splash generator
│   ├── www/index.html            # Branded offline retry fallback screen
│   └── capacitor.config.json     # HTTPS-only app config (com.pookiemovies.app)
├── public/
│   ├── movi/                     # movi-player JS & WebAssembly engine (immutable cached)
│   ├── icon-192.png / icon-512.png
│   ├── manifest.json             # PWA web app manifest
│   └── pkm-logo.png              # Brand mark source
├── src/
│   ├── app/                      # App Router pages & server-side /api/* routes
│   ├── components/               # Hero, MovieCard, DownloadsView, Profile, BottomNav, etc.
│   ├── context/                  # AuthContext, RoomContext, DownloadContext
│   ├── hooks/                    # Custom React hooks
│   ├── lib/                      # Server/client helpers (auth, mongo, tmdb, codec, relay)
│   └── types/                    # Shared TypeScript interfaces
├── .env.example                  # Clean environment variable template (zero secrets)
├── next.config.js                # Security headers & WASM cache rules
├── package.json
└── vercel.json
```

<img src="docs/assets/divider.svg" alt="" width="100%" />

## 📱 Android APK

The Android app is built with **Capacitor 6** inside `mobile/` so the web root stays 100% pure Next.js for Vercel.

<div align="center">
  <a href="https://github.com/giri20007/PookieMovies/releases/latest">
    <img src="https://img.shields.io/github/v/release/giri20007/PookieMovies?style=for-the-badge&color=ff4d7c&label=LATEST_RELEASE" alt="Latest Release" />
  </a>
  <a href="https://github.com/giri20007/PookieMovies/releases/latest/download/PookieMovies.apk">
    <img src="https://img.shields.io/badge/DIRECT_DOWNLOAD-PookieMovies.apk-4ade80?style=for-the-badge&logo=android&logoColor=1d0b13" alt="Direct APK Download" />
  </a>
</div>

| Feature | Detail |
| :--- | :--- |
| **Package ID** | `com.pookiemovies.app` |
| **Transport Security** | HTTPS-only (`usesCleartextTraffic="false"`, `allowBackup="false"`) |
| **Playback** | Hardware-accelerated WebView + Picture-in-Picture support |
| **Navigation** | Modern `OnBackPressedCallback` (navigates in-app history before closing) |
| **Offline UX** | Branded **PkM** retry screen when disconnected |
| **Min / Target SDK** | Android 5.1 (`API 22`) / Android 14 (`API 34`) |

### Automated APK Builds (GitHub Actions)

* **Manual Build:** Go to **Actions → Build Android APK → Run workflow** to build and download the `PookieMovies-apk` artifact.
* **Release Build:** Push a version tag to automatically compile and publish a GitHub Release with `PookieMovies.apk` attached:
  ```bash
  git tag v1.0.1
  git push origin v1.0.1
  ```
* **Optional Release Signing:** Add these secrets under **Settings → Secrets and variables → Actions** (otherwise CI builds a debug-signed APK):
  * `ANDROID_KEYSTORE_BASE64`
  * `ANDROID_KEYSTORE_PASSWORD`
  * `ANDROID_KEY_ALIAS`
  * `ANDROID_KEY_PASSWORD`
* **Regenerate App Icons & Splashes:** Replace `public/pkm-logo.png` and run:
  ```bash
  python3 mobile/scripts/gen_icons.py
  ```

> **Note on Google Sign-In in WebView:** Android WebView restricts standard Google OAuth popups in embedded apps. Use **Email OTP** sign-in inside the APK, or integrate a native Google Sign-In plugin / Chrome Custom Tab flow if desired.

<img src="docs/assets/divider.svg" alt="" width="100%" />

## 🛠️ Self-Hosting

### 1. Clone & Install

```bash
git clone https://github.com/giri20007/PookieMovies.git
cd PookieMovies
npm install
```

### 2. Environment Variables

Copy `.env.example` to `.env.local` and supply your own values:

```bash
cp .env.example .env.local
```

| Variable | Required | Scope | Purpose |
| :--- | :---: | :---: | :--- |
| `TELESTREMIO_ADDON_URL` | Yes | Server | Primary Stremio-compatible addon manifest URL |
| `CNCVERSE_ADDON_URL` | Optional | Server | Secondary fallback addon manifest URL |
| `TMDB_API_KEY` | Yes | Server | TMDB API key for logos, backdrops, cast & trailers |
| `AUTH_SECRET` | Yes | Server | Long random secret for signing sessions (fail-closed) |
| `MONGODB_URI` / `MONGO_URI` | Yes | Server | MongoDB connection string for users, watchlists & rooms |
| `MONGODB_DB` | Optional | Server | Explicit database name (defaults to URI path or `pookiem`) |
| `GOOGLE_CLIENT_ID` / `SECRET` | Optional | Server | Google OAuth credentials for web login |
| `RESEND_API_KEY` / `RESEND_FROM` | Optional | Server | Resend email provider for OTP verification |
| `GMAIL_USER` / `GMAIL_APP_PASSWORD` | Optional | Server | Alternative Gmail SMTP provider for OTP |
| `UPSTASH_REDIS_REST_URL` / `TOKEN` | Optional | Server | Cloud relay fallback for Watch Together rooms |

> **Security Rule:** Never prefix secrets or personal addon URLs with `NEXT_PUBLIC_`.

### 3. Run Locally

```bash
npm run dev       # Start dev server at http://localhost:3000
npx tsc --noEmit  # Type-check TypeScript
npm run build     # Build production bundle
npm start         # Serve production build
```

### 4. Deploy to Vercel

1. Import **`giri20007/PookieMovies`** in Vercel with Root Directory set to **`.`** (default).
2. Add your environment variables under **Project Settings → Environment Variables**.
3. Deploy — `vercel.json` and `next.config.js` configure build output, security headers, and immutable WASM caching automatically.

<img src="docs/assets/divider.svg" alt="" width="100%" />

## 🔌 API Reference

All endpoints live under `src/app/api/` and execute exclusively server-side.

| Route | Purpose |
| :--- | :--- |
| `/api/auth/login` | Rate-limited email login |
| `/api/auth/signup-otp` | Send email OTP via Resend or Gmail SMTP |
| `/api/auth/verify-otp` | Server-side attempt-limited OTP verification |
| `/api/auth/google` & `/callback` | Google OAuth sign-in flow |
| `/api/auth/me` & `/logout` | Session inspection & sign-out |
| `/api/profile` & `/watchlist` | User preferences, avatar & saved titles |
| `/api/stremio/catalog` | Cached discovery rows & search |
| `/api/stremio/meta` | Title metadata & fallback resolution |
| `/api/stremio/streams` | Primary + fallback stream & subtitle resolver |
| `/api/tmdb` & `/api/trailer` | Proxied TMDB metadata & trailers |
| `/api/party` | Watch Together room state with size/rate caps |
| `/api/download` | Authenticated streaming Range download proxy |
| `/api/share-poster` | Dynamic share poster endpoint |

<img src="docs/assets/divider.svg" alt="" width="100%" />

## 🔄 Refreshing Screenshots

Live screenshots and the animated walkthrough GIF are generated automatically by Playwright via GitHub Actions:

```text
Actions → Capture App Screenshots → Run workflow
```

Images are saved under `docs/assets/` and committed directly to `main`.

## 📄 License

Released under the [MIT License](LICENSE).

<div align="center">
  <br />
  <img src="docs/assets/divider.svg" alt="" width="100%" />
  <br />
  <sub>Made with 💗 for smooth movie nights — <b>PookieMovies (PkM)</b></sub>
</div>
