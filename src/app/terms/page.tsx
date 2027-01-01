import type { Metadata } from "next";
import { InfoPageShell } from "../../components/InfoPageShell";

export const metadata: Metadata = {
  title: "Terms of Use · PookieM",
  description: "Terms of use, third-party responsibility, and open-source licensing for PookieMovies.",
};

export default function TermsPage() {
  return (
    <InfoPageShell
      eyebrow="Terms"
      title="Terms of Use"
      summary="Plain-language terms for using the PookieMovies web download portal and Android application."
      updatedLabel="Updated 2027"
      activePath="/terms"
      sections={[
        {
          title: "Personal Media Interface",
          body: "PookieM is provided free of charge as a personal media index, offline download manager, and synchronized watch player. It contains no advertisements or paid subscriptions.",
        },
        {
          title: "Third-Party Sources",
          body: "External streams, metadata, and images come from third-party providers outside our control. You are responsible for ensuring that viewing, streaming, or downloading any third-party media complies with the laws of your region.",
        },
        {
          title: "Open Source & Releases",
          body: "The PookieMovies repository is distributed under the MIT License via GitHub. Only install APK releases published directly from the official GitHub Releases page.",
        },
        {
          title: "Availability",
          body: "The app and web portal are provided as-is without warranties of uninterrupted availability or compatibility with every external source or codec.",
        },
      ]}
      cta={{
        label: "View Latest Releases",
        href: "https://github.com/giri20007/PookieMovies/releases/latest",
        external: true,
      }}
    />
  );
}
