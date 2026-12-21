import type { Metadata, Viewport } from "next";
import { Fredoka, Nunito } from "next/font/google";
import "./globals.css";
import { AccentTheme } from "@/components/AvatarPicker";
import { SoundEffectsProvider } from "@/components/SoundEffects";
import { BottomNav } from "@/components/BottomNav";
import { ToastProvider } from "@/components/ToastProvider";
import { SettingsProvider } from "@/lib/settings";

const fredoka = Fredoka({
  variable: "--font-fredoka",
  subsets: ["latin"],
});
const nunito = Nunito({
  variable: "--font-nunito",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Mpito Fun — Multiplayer Hangout & Party Games",
  description:
    "Play Ludo, Card Games, Truth or Dare, Hint Rush, and Couples games with friends anywhere.",
  manifest: "/manifest.json",
  icons: {
    icon: [
      { url: "/icon-192.svg", type: "image/svg+xml", sizes: "192x192" },
      { url: "/icon-512.svg", type: "image/svg+xml", sizes: "512x512" },
    ],
    apple: "/icon-192.svg",
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#fff8d8",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body className={`${fredoka.variable} ${nunito.variable} min-h-screen antialiased`}>
        <AccentTheme />
        <SettingsProvider>
          <SoundEffectsProvider>
            <ToastProvider>
              {children}
              <BottomNav />
            </ToastProvider>
          </SoundEffectsProvider>
        </SettingsProvider>
      </body>
    </html>
  );
}
