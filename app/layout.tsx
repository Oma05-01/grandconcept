import type { Metadata, Viewport } from "next";
// Fonts are bundled from npm (no call to Google Fonts at build or run time).
import "@fontsource-variable/big-shoulders/wght.css";
import "@fontsource-variable/instrument-sans/wght.css";
import "./globals.css";

const siteUrl =
  process.env.SITE_URL ??
  (process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : "http://localhost:3000");

const description = "See what's showing at Grand Cinemas, Lekki, choose your seats and pay online. Concept preview.";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: "Grand Cinemas Lekki — showtimes and tickets (concept)",
  description,
  openGraph: {
    type: "website",
    siteName: "Grand Cinemas",
    title: "Grand Cinemas Lekki — book your seats online",
    description,
    locale: "en_NG",
  },
  twitter: { card: "summary_large_image", title: "Grand Cinemas Lekki — book your seats online", description },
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
