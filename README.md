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
2. **Android APK:** Because this app relies on server-side API routes (`src/app/api/*`), wrap your deployed HTTPS URL using **Capacitor** (`server.url`) or **Bubblewrap / TWA** instead of static export (`output: 'export'`). Signed release APKs can be distributed through **GitHub Releases**.

## License

Released under the [MIT License](LICENSE).
