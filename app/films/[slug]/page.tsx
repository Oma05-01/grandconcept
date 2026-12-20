import Link from "next/link";
import { notFound } from "next/navigation";
import { DateStrip, Poster, ShowtimeStub } from "@/components/Showtimes";
import { Footer, Header } from "@/components/SiteChrome";
import { addDays, formatDayLong, formatReleaseDate, isValidDate, lagosDate, lagosDayStartIso, naira, nextDays, runtime , nowMs } from "@/lib/format";
import { store } from "@/lib/store";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: PageProps<"/films/[slug]">) {
  const film = await store.getFilmBySlug((await params).slug);
  return { title: film ? `${film.title} — Grand Cinemas Lekki` : "Film not found" };
}

export default async function FilmPage({ params, searchParams }: PageProps<"/films/[slug]">) {
  const { slug } = await params;
  const sp = await searchParams;
  const film = await store.getFilmBySlug(slug);
  if (!film) notFound();

  const today = lagosDate();
  const days = nextDays(7, today);
  const requested = typeof sp.date === "string" ? sp.date : undefined;
  const selected = isValidDate(requested) && days.includes(requested) ? requested : today;
  const times = film.status === "now_showing"
    ? await store.listShowtimes(lagosDayStartIso(selected), lagosDayStartIso(addDays(selected, 1)), film.id)
    : [];
  const now = nowMs();

  return (
    <>
      <Header />
      <main className="mx-auto w-full max-w-6xl px-5 pb-16">
        <Link href={`/?date=${selected}#showtimes`} className="text-sm text-muted hover:text-ink">Back to all showtimes</Link>
        <div className="mt-6 grid gap-8 sm:grid-cols-[260px_1fr] sm:gap-12">
          <Poster src={film.posterUrl} title={film.title} className="aspect-[27/34] w-48 rounded-lg sm:w-full" />
          <div className="min-w-0">
            <p className="text-muted">
              {film.genre}
              {film.runtimeMins ? <> <span aria-hidden>/</span> {runtime(film.runtimeMins)}</> : null} <span aria-hidden>/</span>{" "}
              <span className="rounded border border-ink/30 px-1 text-xs font-medium text-ink">{film.rating}</span>
            </p>
            <h1 className="mt-2 font-display text-5xl font-extrabold leading-[0.95] tracking-tight sm:text-7xl">{film.title}</h1>
            <p className="mt-5 max-w-2xl text-lg leading-relaxed text-muted">{film.synopsis}</p>
            {film.trailerUrl && (
              <a href={film.trailerUrl} target="_blank" rel="noreferrer" className="mt-4 inline-block font-medium text-magenta hover:underline">
                Watch trailer
              </a>
            )}

            {film.status === "now_showing" ? (
              <section id="showtimes" className="mt-10 scroll-mt-4">
                <h2 className="mb-4 font-display text-3xl font-extrabold tracking-tight">Book seats</h2>
                <DateStrip days={days} selected={selected} basePath={`/films/${film.slug}`} today={today} />
                <p className="mt-5 text-sm text-muted">{formatDayLong(selected)}</p>
                {times.length ? (
                  <div className="mt-3 flex flex-wrap items-center gap-2.5">
                    {times.map((st) => <ShowtimeStub key={st.id} st={st} now={now} />)}
                    <span className="ml-1 text-sm text-muted">{naira(times[0].price)} per seat</span>
                  </div>
                ) : (
                  <p className="mt-3 text-muted">Not showing on this day. Try another date.</p>
                )}
              </section>
            ) : (
              <p className="mt-10 text-lg">
                Opens {film.releaseDate ? formatReleaseDate(film.releaseDate) : "soon"}. Booking opens closer to the date.
              </p>
            )}
          </div>
        </div>
      </main>
      <Footer />
    </>
  );
}
