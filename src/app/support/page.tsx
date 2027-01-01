import type { Metadata } from "next";
import { InfoPageShell } from "../../components/InfoPageShell";

export const metadata: Metadata = {
  title: "Support & Help · PookieM",
  description: "Troubleshooting playback, Watch Together rooms, voice chat, and Android APK installs.",
};

export default function SupportPage() {
  return (
    <InfoPageShell
      eyebrow="Help Center"
      title="Support & Help"
      summary="Quick answers for smooth playback, Watch Together room sync, Email OTP sign-in, and installing updates on Android phones and tablets."
      updatedLabel="Updated 2027"
      activePath="/support"
      sections={[
        {
          title: "Stream Won’t Load or Buffers",
          body: "Different releases use different codecs and hosts. If a video fails to start or stutters on your device, switch to another quality entry on the movie detail page or inside the player menu.",
          bullets: [
            "Prefer SDR or H.264/HEVC files matched to your phone’s hardware decoder.",
            "Try a smaller file size if you are on cellular data.",
          ],
        },
        {
          title: "Watch Together & Voice Chat",
          body: "Watch Together rooms sync play/pause, seek position, reactions, and live chat directly between partners using PeerJS P2P with fallback relay support.",
          bullets: [
            "Keep both devices on the same title or episode for tight frame sync.",
            "Allow Microphone permission in Android app settings if voice chat does not connect, then reopen the room.",
          ],
        },
        {
          title: "Installing & Updating the APK",
          body: "Download the latest PookieMovies.apk from GitHub Releases and open it directly on Android 5.1+ to install over your previous version without losing local settings.",
          bullets: [
            "If prompted, enable Install unknown apps for your browser or file manager.",
            "Use Email OTP to sign in inside the Android app since WebView blocks standard Google OAuth popups.",
          ],
        },
      ]}
      cta={{
        label: "Open GitHub Issues",
        href: "https://github.com/giri20007/PookieMovies/issues",
        external: true,
      }}
    />
  );
}
