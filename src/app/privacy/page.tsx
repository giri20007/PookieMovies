import type { Metadata } from "next";
import { InfoPageShell } from "../../components/InfoPageShell";

export const metadata: Metadata = {
  title: "Privacy Policy · PookieM",
  description: "How PookieMovies handles local storage, Watch Together sessions, Email OTP, and Android permissions.",
};

export default function PrivacyPage() {
  return (
    <InfoPageShell
      eyebrow="Privacy"
      title="Privacy Policy"
      summary="PookieM is built with zero ads, zero tracking SDKs, and minimal data stored only where needed for syncing your watchlist or running a Watch Together room."
      updatedLabel="Updated 2027"
      activePath="/privacy"
      sections={[
        {
          title: "Browsing Without an Account",
          body: "No account is required to browse movies, explore moods, or inspect releases. Theme preferences (Fade light / Berry dark), saved items, and playback progress stay stored locally on your own device.",
        },
        {
          title: "Email OTP Sign-In & Watchlist Sync",
          body: "If you choose to sign in with Email OTP inside the app, your email address is used strictly to verify your login code and keep your avatar, mascot companion, genres, and watchlist synced across devices.",
        },
        {
          title: "Watch Together Rooms",
          body: "Rooms temporarily relay session data—room code, playback position, chat messages, reactions, and optional WebRTC voice streams—only while a room is active. Voice audio is sent peer-to-peer whenever possible.",
        },
        {
          title: "Android APK Permissions",
          body: "The open-source Android wrapper enforces HTTPS-only transport, disables cloud backup, and does not request contacts, SMS, or location access.",
          bullets: [
            "Network access for fetching metadata, streams, and downloads.",
            "Optional microphone and camera access strictly when using Watch Together calls.",
          ],
        },
      ]}
      cta={{
        label: "Inspect Source on GitHub",
        href: "https://github.com/giri20007/PookieMovies",
        external: true,
      }}
    />
  );
}
