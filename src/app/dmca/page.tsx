import type { Metadata } from "next";
import { InfoPageShell } from "../../components/InfoPageShell";

export const metadata: Metadata = {
  title: "DMCA & Content Notice · PookieM",
  description: "Hosting disclaimer and copyright takedown notice information for PookieMovies.",
};

export default function DmcaPage() {
  return (
    <InfoPageShell
      eyebrow="Legal Notice"
      title="DMCA & Content Notice"
      summary="PookieMovies is a lightweight open-source interface and synchronized video player. It does not host, upload, or store media files on its own servers."
      updatedLabel="Updated 2027"
      activePath="/dmca"
      sections={[
        {
          title: "No Hosted Media",
          body: "PookieM does not upload, copy, transcode, or host any movies, series, episodes, or video files on our infrastructure. Playback runs client-side directly from external public sources chosen by the user.",
        },
        {
          title: "External Metadata & Indexes",
          body: "Titles, posters, backdrops, ratings, and available stream listings are fetched dynamically from external public metadata APIs and user-accessible third-party indexes.",
        },
        {
          title: "Copyright Removal Requests",
          body: "If you are a copyright owner (or authorized agent) and want content removed from the internet, please submit your notice directly to the hosting service where the file resides. You may also open an issue on our GitHub repository with the details below so we can review any app-level reference:",
          bullets: [
            "Identification of the copyrighted work claimed to be infringed.",
            "The exact source URL or metadata ID involved.",
            "Your contact details and a statement of good-faith belief and accuracy.",
          ],
        },
      ]}
      cta={{
        label: "Report on GitHub",
        href: "https://github.com/giri20007/PookieMovies/issues",
        external: true,
      }}
    />
  );
}
