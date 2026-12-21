import type { Metadata } from "next";
import "./globals.css";
import { AccentTheme } from "@/components/AvatarPicker";

export const metadata: Metadata = {
  title: "Mpito Fun — Multiplayer Hangout & Party Games",
  description:
    "Play Ludo, Card Games, Truth or Dare, Hint Rush, and Couples games with friends anywhere.",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body className="min-h-screen antialiased">
        <AccentTheme />
        {children}
      </body>
    </html>
  );
}
