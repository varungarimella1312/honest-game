import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Honest Game",
  description:
    "Track games you have played, write spoiler-safe reviews, and curate ranked lists.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className="h-full antialiased">
      <body className="min-h-full flex flex-col bg-[var(--bg-canvas)] text-[var(--text-primary)]">
        {children}
      </body>
    </html>
  );
}
