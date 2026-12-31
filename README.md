<div align="center">

  <a href="https://github.com/giri20007/PookieMovies/releases/latest/download/PookieMovies.apk">
    <img src="docs/assets/banner.svg" alt="PookieMovies Official Android App Banner" width="100%" />
  </a>

  <br />

  <p>
    <a href="https://github.com/giri20007/PookieMovies/releases/latest/download/PookieMovies.apk">
      <img src="https://img.shields.io/badge/DOWNLOAD_APK-v1.0.0_(5.2_MB)-ff4d7c?style=for-the-badge&logo=android&logoColor=white" alt="Download Android APK" />
    </a>
    <a href="https://github.com/giri20007/PookieMovies/releases/latest">
      <img src="https://img.shields.io/github/v/release/giri20007/PookieMovies?style=for-the-badge&color=1d0b13&label=LATEST_RELEASE" alt="Latest Release" />
    </a>
    <a href="https://github.com/giri20007/PookieMovies/actions/workflows/build-android-apk.yml">
      <img src="https://img.shields.io/github/actions/workflow/status/giri20007/PookieMovies/build-android-apk.yml?style=for-the-badge&logo=githubactions&logoColor=white&label=APK_BUILD" alt="APK Build Status" />
    </a>
  </p>

  <p>
    <img src="https://img.shields.io/badge/Platform-Android_5.1%2B-4ade80?style=flat-square&logo=android&logoColor=white" alt="Android 5.1+" />
    <img src="https://img.shields.io/badge/Capacitor-6-119EFF?style=flat-square&logo=capacitor&logoColor=white" alt="Capacitor 6" />
    <img src="https://img.shields.io/badge/Engine-movi.wasm-ff4d7c?style=flat-square" alt="movi.wasm Engine" />
    <img src="https://img.shields.io/badge/TypeScript-5.4-3178C6?style=flat-square&logo=typescript&logoColor=white" alt="TypeScript" />
    <img src="https://img.shields.io/badge/MongoDB-Atlas-47A248?style=flat-square&logo=mongodb&logoColor=white" alt="MongoDB" />
    <img src="https://img.shields.io/badge/License-MIT-ff8fb0?style=flat-square" alt="MIT License" />
  </p>

  <p>
    <b>A tactile, blush-silk Android streaming app — featuring WebAssembly playback, P2P Watch Together rooms, and a 4× parallel downloads manager.</b>
  </p>

  <p>
    <a href="#-download--install">Download APK</a> ·
    <a href="#-in-app-preview">Preview</a> ·
    <a href="#-screenshots">Screenshots</a> ·
    <a href="#-features">Features</a> ·
    <a href="#-architecture">Architecture</a> ·
    <a href="#-build-from-source">Build from Source</a> ·
    <a href="#-api-reference">API Reference</a>
  </p>

</div>

<img src="docs/assets/highlights.svg" alt="PookieMovies Key Highlights" width="100%" />

<img src="docs/assets/divider.svg" alt="" width="100%" />

## 📲 Download &amp; Install

<div align="center">
  <a href="https://github.com/giri20007/PookieMovies/releases/latest/download/PookieMovies.apk">
    <img src="https://img.shields.io/badge/DIRECT_DOWNLOAD-PookieMovies.apk_(5.2_MB)-4ade80?style=for-the-badge&logo=android&logoColor=1d0b13" alt="Direct APK Download" />
  </a>
</div>

<br />

1. Tap **Download APK** above to grab the latest **`PookieMovies.apk`** from [GitHub Releases](https://github.com/giri20007/PookieMovies/releases/latest).
2. Open the downloaded file on your Android phone or tablet (enable **Install unknown apps** for your browser/file manager if prompted).
3. Launch **PookieMovies (PkM)**, sign in with **Email OTP**, and start streaming.

| Spec | Detail |
| :--- | :--- |
| **Package ID** | `com.pookiemovies.app` |
| **APK Size** | `~5.2 MB` |
| **Min / Target SDK** | Android 5.1 (`API 22`) / Android 14 (`API 34`) |
| **Transport Security** | HTTPS-only (`usesCleartextTraffic="false"`, `allowBackup="false"`) |
| **Playback** | Hardware-accelerated WebView + Picture-in-Picture support |
| **Navigation** | Modern `OnBackPressedCallback` (navigates in-app history before exiting) |
| **Offline UX** | Branded **PkM** retry screen when disconnected |

> **Sign-In Tip:** Android WebView restricts standard Google OAuth popups inside embedded apps, so use **Email OTP** sign-in inside the APK.

<img src="docs/assets/divider.svg" alt="" width="100%" />

## ✨ In-App Preview

<div align="center">
  <img src="docs/assets/app-walkthrough.gif" alt="PookieMovies Animated In-App Walkthrough" width="92%" />
  <br />
  <sub><em>Animated walkthrough of the PookieMovies app — hero carousel, Top 10 &amp; Trending rows, title details, and profile onboarding.</em></sub>
</div>

<img src="docs/assets/divider.svg" alt="" width="100%" />

## 📸 Screenshots

### Phone Experience (Android APK)

<div align="center">
  <table>
    <tr>
      <td align="center" width="50%">
        <img src="docs/assets/snap-mobile-home.png" alt="Android Home Screen" width="320" />
        <br />
        <sub><b>Home &amp; Floating Bottom Dock</b><br />Thumb-friendly navigation &amp; featured hero carousel</sub>
      </td>
      <td align="center" width="50%">
        <img src="docs/assets/snap-mobile-rows.png" alt="Android Top 10 and Trending" width="320" />
        <br />
        <sub><b>Top 10, Trending &amp; Discovery</b><br />Smooth vertical feed with rank numerals &amp; bow mascot</sub>
      </td>
    </tr>
  </table>
</div>

### Tablet &amp; Landscape Mode

<table>
  <tr>
    <td align="center" width="50%">
      <img src="docs/assets/snap-desktop-home.png" alt="Tablet Home Hero" width="100%" />
      <br />
      <sub><b>Featured Hero &amp; Floating Nav</b><br />Blush-silk linen texture, rating pill &amp; quick actions</sub>
    </td>
    <td align="center" width="50%">
      <img src="docs/assets/snap-desktop-rows.png" alt="Tablet Top 10 and Trending Rows" width="100%" />
      <br />
      <sub><b>Top 10 &amp; Trending Carousels</b><br />Deduplicated rows with giant rank numerals &amp; bow mascot</sub>
    </td>
  </tr>
  <tr>
    <td align="center" width="50%">
      <img src="docs/assets/snap-desktop-detail.png" alt="Tablet Movie Detail Page" width="100%" />
      <br />
      <sub><b>Title Detail &amp; File Selector</b><br />Backdrop artwork, metadata chips, trailers &amp; stream files</sub>
    </td>
    <td align="center" width="50%">
      <img src="docs/assets/snap-desktop-onboarding.png" alt="Tablet Onboarding Screen" width="100%" />
      <br />
      <sub><b>Profile Onboarding</b><br />Customize avatar, mascot companion &amp; favorite genres</sub>
    </td>
  </tr>
</table>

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
        <li>WebAssembly-accelerated playback served with immutable 1-year caching</li>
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
        <li>Email OTP verification (Resend / Gmail SMTP) + optional OAuth</li>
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
  <img src="docs/assets/architecture.svg" alt="PookieMovies App Architecture" width="100%" />
</div>

### Repository Layout

```text
PookieMovies/
├── .github/workflows/
│   ├── build-android-apk.yml     # Automated Capacitor APK build & GitHub Release publishing
│   └── capture-screenshots.yml   # Headless Playwright screenshot & GIF generator
├── docs/assets/                  # Animated SVGs, live screenshots & walkthrough GIF
├── mobile/                       # Capacitor 6 Android app project
│   ├── android/                  # Native Gradle project, themes, icons & splash screens
│   ├── scripts/gen_icons.py      # Pure-Python PNG icon & splash generator
│   ├── www/index.html            # Branded offline retry fallback screen
│   └── capacitor.config.json     # HTTPS-only app config (com.pookiemovies.app)
├── public/
│   ├── movi/                     # movi-player JS & WebAssembly engine (immutable cached)
│   ├── icon-192.png / icon-512.png
│   ├── manifest.json             # App metadata & icons
│   └── pkm-logo.png              # Brand mark source
├── src/
│   ├── app/                      # App Router views & server-side /api/* routes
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

## 🛠️ Build from Source

### 1. Build Your Own Android APK (GitHub Actions)

1. Fork this repository and update `server.url` in `mobile/capacitor.config.json` to your own deployed HTTPS server.
2. Go to **Actions → Build Android APK → Run workflow**, or push a version tag to auto-publish a Release:
   ```bash
   git tag v1.0.1
   git push origin v1.0.1
   ```
3. **Optional Release Signing:** Add these secrets under **Settings → Secrets and variables → Actions** (without them, CI builds a debug-signed APK):
   * `ANDROID_KEYSTORE_BASE64`
   * `ANDROID_KEYSTORE_PASSWORD`
   * `ANDROID_KEY_ALIAS`
   * `ANDROID_KEY_PASSWORD`
4. **Regenerate App Icons & Splashes:** Replace `public/pkm-logo.png` and run:
   ```bash
   python3 mobile/scripts/gen_icons.py
   ```

### 2. Self-Host the App Server

```bash
git clone https://github.com/giri20007/PookieMovies.git
cd PookieMovies
npm install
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
| `GOOGLE_CLIENT_ID` / `SECRET` | Optional | Server | Google OAuth credentials |
| `RESEND_API_KEY` / `RESEND_FROM` | Optional | Server | Resend email provider for OTP verification |
| `GMAIL_USER` / `GMAIL_APP_PASSWORD` | Optional | Server | Alternative Gmail SMTP provider for OTP |
| `UPSTASH_REDIS_REST_URL` / `TOKEN` | Optional | Server | Cloud relay fallback for Watch Together rooms |

> **Security Rule:** Never prefix secrets or personal addon URLs with `NEXT_PUBLIC_`.

```bash
npm run dev       # Local dev server
npx tsc --noEmit  # Type-check TypeScript
npm run build     # Production build
npm start         # Run production server
```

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

Screenshots and the animated walkthrough GIF are captured automatically via GitHub Actions:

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
