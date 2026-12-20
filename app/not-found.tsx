import Link from "next/link";
import { Footer, Header } from "@/components/SiteChrome";

export default function NotFound() {
  return (
    <>
      <Header />
      <main className="mx-auto w-full max-w-6xl flex-1 px-5 py-16">
        <h1 className="font-display text-5xl font-extrabold tracking-tight">We couldn&apos;t find that page</h1>
        <p className="mt-3 text-muted">The film, showtime or booking may have been removed.</p>
        <Link href="/" className="mt-6 inline-block rounded-md bg-ink px-5 py-3 font-medium text-white hover:bg-magenta">See what&apos;s showing</Link>
      </main>
      <Footer />
    </>
  );
}
