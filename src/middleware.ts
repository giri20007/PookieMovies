import { NextRequest, NextResponse } from "next/server";

/**
 * Optional App-Only Gate:
 * Set APP_ONLY_MODE=true in Vercel Environment Variables once users have
 * updated to PookieMovies APK v1.0.1+ (which sends "PookieMoviesApp/1.0"
 * in its User-Agent). Regular browsers are shown the /get-app download
 * landing page instead of the full app UI.
 *
 * Defaults to OFF so older v1.0.0 APK installs continue working seamlessly.
 */
const APP_UA_MARKER = "PookieMoviesApp/";

export function middleware(req: NextRequest) {
  if (process.env.APP_ONLY_MODE !== "true") {
    return NextResponse.next();
  }

  const { pathname } = req.nextUrl;

  // Always allow APIs, static assets, player WASM, PWA metadata, /get-app, and footer info pages
  if (
    pathname.startsWith("/api/") ||
    pathname.startsWith("/_next/") ||
    pathname.startsWith("/movi/") ||
    pathname === "/get-app" ||
    pathname === "/dmca" ||
    pathname === "/support" ||
    pathname === "/privacy" ||
    pathname === "/terms" ||
    pathname === "/manifest.json" ||
    pathname === "/favicon.ico" ||
    pathname.endsWith(".png") ||
    pathname.endsWith(".svg") ||
    pathname.endsWith(".ico") ||
    pathname.endsWith(".webp") ||
    pathname.endsWith(".wasm")
  ) {
    return NextResponse.next();
  }

  const ua = req.headers.get("user-agent") || "";
  if (ua.includes(APP_UA_MARKER)) {
    return NextResponse.next();
  }

  const url = req.nextUrl.clone();
  url.pathname = "/get-app";
  return NextResponse.rewrite(url);
}

export const config = {
  matcher: ["/((?!_next/static|_next/image).*)"],
};
