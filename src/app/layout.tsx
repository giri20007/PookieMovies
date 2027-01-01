import type { Metadata, Viewport } from "next";
import "./globals.css";
import { AuthProvider } from "../context/AuthContext";
import { RoomProvider } from "../context/RoomContext";
import { DownloadProvider } from "../context/DownloadContext";
import { ThemeProvider } from "../context/ThemeContext";
import { AuthModal } from "../components/AuthModal";
import {
  EditProfileModal,
  PreferencesModal,
} from "../components/OnboardingModal";

export const viewport: Viewport = {
  themeColor: "#b54572",
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
  viewportFit: "cover",
};

export const metadata: Metadata = {
  metadataBase: new URL("https://pookiemovies.vercel.app"),
  title: "PookieM",
  description: "Watch movies and series on PookieM.",
  manifest: "/manifest.json",
  appleWebApp: {
    capable: true,
    title: "PookieM",
    statusBarStyle: "default",
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <script
          dangerouslySetInnerHTML={{
            __html: `(function(){try{var m=localStorage.getItem('pkm-getapp-mode');var v=m==='dark'?'dark':'light';document.documentElement.setAttribute('data-winter-mode',v);document.documentElement.setAttribute('data-app-theme',v);}catch(e){}})();`,
          }}
        />
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=Anton&family=JetBrains+Mono:wght@500;700&family=Space+Grotesk:wght@400;500;600;700&display=swap"
          rel="stylesheet"
        />
      </head>
      <body className="min-h-screen bg-[#f7dce6] text-[#1b0a12] font-sans antialiased selection:bg-[#ff4d7c] selection:text-[#fffafc]">
        {/* Subtle tactile paper grain overlay */}
        <div className="paper" aria-hidden="true" />
        <div className="relative z-10">
          <ThemeProvider>
            <AuthProvider>
              <RoomProvider>
                <DownloadProvider>
                  {children}
                  <AuthModal />
                  <EditProfileModal />
                  <PreferencesModal />
                </DownloadProvider>
              </RoomProvider>
            </AuthProvider>
          </ThemeProvider>
        </div>
      </body>
    </html>
  );
}
