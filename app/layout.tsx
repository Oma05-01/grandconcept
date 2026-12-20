import type { Metadata, Viewport } from "next";
// Fonts are bundled from npm (no call to Google Fonts at build or run time).
import "@fontsource-variable/big-shoulders/wght.css";
import "@fontsource-variable/instrument-sans/wght.css";
import "./globals.css";

export const metadata: Metadata = {
  title: "Grand Cinemas Lekki — showtimes and tickets (concept)",
  description: "Concept redesign: see what's showing at Grand Cinemas, Lekki and book seats online.",
  // Concept preview: keep it out of search results.
  robots: { index: false, follow: false },
};

export const viewport: Viewport = { themeColor: "#170f1e" };

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className="antialiased">
      <body className="min-h-dvh flex flex-col">{children}</body>
    </html>
  );
}
