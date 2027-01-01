import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "PookieM · Logo Preview",
  robots: { index: false, follow: false },
};

export default function LogoPreviewPage() {
  return (
    <main className="min-h-screen bg-[#1b0a12] px-5 py-12 text-[#fff8fb]">
      <div className="mx-auto max-w-4xl space-y-10">
        <div className="text-center space-y-2">
          <p className="font-mono text-[11px] uppercase tracking-[0.22em] text-[#ff8fb0]">
            Brand Preview · Temporary
          </p>
          <h1 className="font-display text-4xl sm:text-5xl uppercase tracking-wide">
            Pick your 3D Glass Logo
          </h1>
          <p className="text-sm text-[#ffe6ef]/75">
            Compare Style A (rounded plush crystal), Style B (sharp editorial
            faceted crystal), and the matching bold PkM app icon.
          </p>
        </div>

        <section className="space-y-4 rounded-3xl border border-white/15 bg-[#1b0a12] p-5 sm:p-8 shadow-2xl">
          <div className="flex items-center justify-between gap-4">
            <h2 className="font-display text-2xl uppercase tracking-wide">
              Style A — Rounded Plush Crystal
            </h2>
            <span className="rounded-full bg-[#ff4d7c]/20 border border-[#ff4d7c]/40 px-3 py-1 font-mono text-[11px] text-[#ff9ec0]">
              Option A
            </span>
          </div>
          <div className="overflow-hidden rounded-2xl border border-white/10">
            <img
              src="/brand/candidates/style-a.jpg"
              alt="PookieM Style A Rounded Plush 3D Glass Wordmark"
              className="block w-full h-auto"
            />
          </div>
        </section>

        <section className="space-y-4 rounded-3xl border border-white/15 bg-[#1b0a12] p-5 sm:p-8 shadow-2xl">
          <div className="flex items-center justify-between gap-4">
            <h2 className="font-display text-2xl uppercase tracking-wide">
              Style B — Editorial Faceted Crystal
            </h2>
            <span className="rounded-full bg-[#ff4d7c]/20 border border-[#ff4d7c]/40 px-3 py-1 font-mono text-[11px] text-[#ff9ec0]">
              Option B
            </span>
          </div>
          <div className="overflow-hidden rounded-2xl border border-white/10">
            <img
              src="/brand/candidates/style-b.jpg"
              alt="PookieM Style B Editorial Faceted 3D Glass Wordmark"
              className="block w-full h-auto"
            />
          </div>
        </section>

        <section className="space-y-4 rounded-3xl border border-white/15 bg-[#1b0a12] p-5 sm:p-8 shadow-2xl">
          <div className="flex items-center justify-between gap-4">
            <h2 className="font-display text-2xl uppercase tracking-wide">
              Matching App Icon — Bold PkM
            </h2>
            <span className="rounded-full bg-white/10 border border-white/20 px-3 py-1 font-mono text-[11px] text-[#ffe6ef]">
              Icon v3
            </span>
          </div>
          <div className="mx-auto max-w-sm overflow-hidden rounded-[22%] border border-white/15 shadow-2xl">
            <img
              src="/brand/candidates/pkm-v3.jpg"
              alt="Bold chunky PkM 3D Liquid Glass App Icon"
              className="block w-full h-auto"
            />
          </div>
          <p className="text-center text-xs text-[#ffe6ef]/65">
            Previewed at squircle launcher crop. Reply &ldquo;A&rdquo; or &ldquo;B&rdquo; and I&rsquo;ll extract transparent PNGs, regenerate all Android/PWA icons, replace the live logo everywhere, and remove this page.
          </p>
        </section>
      </div>
    </main>
  );
}
