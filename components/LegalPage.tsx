import { Footer, Header } from "./SiteChrome";

/** Shared layout for the privacy and terms pages. */
export default function LegalPage({ title, updated, children }: { title: string; updated: string; children: React.ReactNode }) {
  return (
    <>
      <Header />
      <main className="mx-auto w-full max-w-2xl flex-1 px-5 pb-16">
        <p className="rounded-md border border-[#e7a83b]/60 bg-[#e7a83b]/10 px-4 py-3 text-sm">
          Draft for Grand Cinemas to review with their lawyer before launch. Text in [brackets] needs their decision.
        </p>
        <h1 className="mt-8 font-display text-5xl font-extrabold tracking-tight">{title}</h1>
        <p className="mt-2 text-sm text-muted">Last updated {updated}</p>
        <div className="mt-8 space-y-4 leading-relaxed [&_h2]:mt-10 [&_h2]:font-display [&_h2]:text-2xl [&_h2]:font-extrabold [&_li]:ml-5 [&_li]:list-disc [&_ul]:space-y-1.5">
          {children}
        </div>
      </main>
      <Footer />
    </>
  );
}
