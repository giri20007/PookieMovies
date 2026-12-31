import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Download PookieMovies for Android",
  description:
    "Get the official PookieMovies Android APK — smooth streaming, Watch Together rooms, and parallel downloads.",
};

const APK_DOWNLOAD_URL =
  "https://github.com/giri20007/PookieMovies/releases/latest/download/PookieMovies.apk";
const RELEASES_URL = "https://github.com/giri20007/PookieMovies/releases/latest";

export default function GetAppPage() {
  return (
    <main className="min-h-screen flex items-center justify-center px-5 py-12 bg-[#1d0b13] text-[#f7dce6]">
      <div className="w-full max-w-md rounded-3xl border border-[#f7dce6]/15 bg-[#260f19]/95 p-8 text-center shadow-2xl shadow-black/50 backdrop-blur">
        {/* App Icon */}
        <div className="mx-auto mb-5 h-24 w-24 overflow-hidden rounded-[26px] border border-[#ff4d7c]/40 bg-[#1d0b13] shadow-lg shadow-[#ff4d7c]/20">
          <img
            src="/icon-192.png"
            alt="PookieMovies"
            className="h-full w-full object-cover"
          />
        </div>

        {/* Badge */}
        <div className="mb-3 inline-flex items-center gap-2 rounded-full border border-[#ff4d7c]/40 bg-[#ff4d7c]/15 px-3.5 py-1 text-[11px] font-bold uppercase tracking-[0.14em] text-[#ffd1df]">
          <span className="h-2 w-2 rounded-full bg-[#4ade80]" />
          Official Android App
        </div>

        <h1 className="text-3xl font-extrabold tracking-tight text-[#fffafc]">
          Pookie<span className="text-[#ff4d7c]">Movies</span>
        </h1>
        <p className="mt-3 text-sm leading-relaxed text-[#f7dce6]/80">
          PookieMovies is available exclusively as an Android app for the
          smoothest playback, Watch Together rooms, and parallel downloads.
        </p>

        {/* Feature Chips */}
        <div className="mt-5 flex flex-wrap items-center justify-center gap-2 text-[11px] font-semibold text-[#f7dce6]/85">
          <span className="rounded-full border border-[#f7dce6]/15 bg-[#1d0b13]/70 px-3 py-1">
            Android 5.1+
          </span>
          <span className="rounded-full border border-[#f7dce6]/15 bg-[#1d0b13]/70 px-3 py-1">
            ~5.2 MB APK
          </span>
          <span className="rounded-full border border-[#f7dce6]/15 bg-[#1d0b13]/70 px-3 py-1">
            Watch Together
          </span>
        </div>

        {/* CTA */}
        <div className="mt-7 flex flex-col gap-3">
          <a
            href={APK_DOWNLOAD_URL}
            className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-[#ff4d7c] px-6 py-3.5 text-sm font-bold text-[#fffafc] shadow-lg shadow-[#ff4d7c]/30 transition hover:bg-[#ff356b] active:scale-[0.98]"
          >
            Download APK (Latest)
          </a>
          <Link
            href={RELEASES_URL}
            className="inline-flex w-full items-center justify-center rounded-full border border-[#f7dce6]/20 bg-transparent px-6 py-3 text-xs font-semibold text-[#f7dce6]/85 transition hover:border-[#f7dce6]/40 hover:text-[#fffafc]"
          >
            View Release Notes on GitHub
          </Link>
        </div>

        {/* Install Steps */}
        <div className="mt-7 rounded-2xl border border-[#f7dce6]/10 bg-[#180910]/80 p-4 text-left text-xs text-[#f7dce6]/75">
          <p className="mb-2 font-bold uppercase tracking-wider text-[#ff8fb0]">
            Quick Install
          </p>
          <ol className="list-decimal space-y-1.5 pl-4 leading-relaxed">
            <li>Download the latest APK file above.</li>
            <li>Open it and allow &ldquo;Install unknown apps&rdquo; if asked.</li>
            <li>Launch PookieMovies and sign in with Email OTP.</li>
          </ol>
        </div>
      </div>
    </main>
  );
}
