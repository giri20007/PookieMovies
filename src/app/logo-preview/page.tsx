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
          <p className="font-mono text-[11px] uppercase tracking-[0.22em] text-[#ff4d7c]">
            Flat Brand Concepts · Zero 3D Glass
          </p>
          <h1 className="font-display text-4xl sm:text-5xl uppercase tracking-wide">
            Pick your PookieM Logo
          </h1>
          <p className="text-sm text-[#f7dce6]/75">
            Clean, flat, timeless marks built in your exact #1b0a12 / #fffafc /
            #ff4d7c palette.
          </p>
        </div>

        <div className="grid gap-6 sm:grid-cols-2">
          <section className="space-y-4 rounded-3xl border border-white/15 bg-[#1b0a12] p-5 sm:p-6">
            <div className="flex items-center justify-between gap-3">
              <h2 className="font-display text-xl uppercase tracking-wide">
                1 · Play-Bow Icon
              </h2>
              <span className="rounded-full bg-[#ff4d7c]/20 border border-[#ff4d7c]/40 px-2.5 py-0.5 font-mono text-[10.5px] text-[#ff9ec0]">
                Option 1
              </span>
            </div>
            <div className="mx-auto max-w-[260px] overflow-hidden rounded-[22%] border border-white/15 shadow-xl">
              <img
                src="/brand/candidates/play-bow.jpg"
                alt="PookieM Play-Bow Flat Icon"
                className="block w-full h-auto"
              />
            </div>
            <p className="text-center text-xs text-[#f7dce6]/70">
              Iconic ribbon bow with a white movie Play triangle in the knot.
              Works at 16px favicon or full splash screen.
            </p>
          </section>

          <section className="space-y-4 rounded-3xl border border-white/15 bg-[#1b0a12] p-5 sm:p-6">
            <div className="flex items-center justify-between gap-3">
              <h2 className="font-display text-xl uppercase tracking-wide">
                2 · Bold PkM + Play
              </h2>
              <span className="rounded-full bg-[#ff4d7c]/20 border border-[#ff4d7c]/40 px-2.5 py-0.5 font-mono text-[10.5px] text-[#ff9ec0]">
                Option 2
              </span>
            </div>
            <div className="mx-auto max-w-[260px] overflow-hidden rounded-[22%] border border-white/15 shadow-xl">
              <img
                src="/brand/candidates/pkm-play.jpg"
                alt="PookieM Bold PkM Monogram with Play Notch"
                className="block w-full h-auto"
              />
            </div>
            <p className="text-center text-xs text-[#f7dce6]/70">
              Sharp heavy PkM monogram with a crisp white Play triangle tucked
              into the M notch.
            </p>
          </section>
        </div>

        <section className="space-y-4 rounded-3xl border border-white/15 bg-[#1b0a12] p-5 sm:p-8">
          <div className="flex items-center justify-between gap-4">
            <h2 className="font-display text-2xl uppercase tracking-wide">
              3 · Full Wordmark Lockup
            </h2>
            <span className="rounded-full bg-[#ff4d7c]/20 border border-[#ff4d7c]/40 px-3 py-1 font-mono text-[11px] text-[#ff9ec0]">
              Option 3
            </span>
          </div>
          <div className="overflow-hidden rounded-2xl border border-white/10">
            <img
              src="/brand/candidates/pookiem-lockup.jpg"
              alt="PookieM Play-Bow Full Horizontal Wordmark Lockup"
              className="block w-full h-auto"
            />
          </div>
          <p className="text-center text-xs text-[#f7dce6]/70">
            Play-Bow icon paired with clean tight-tracked geometric PookieM
            lettering — I can ship this as crisp zero-KB vector SVG for light &amp;
            dark modes everywhere.
          </p>
        </section>
      </div>
    </main>
  );
}
