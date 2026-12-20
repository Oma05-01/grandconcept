import Link from "next/link";
import { DateStrip, Poster, ShowtimeStub } from "@/components/Showtimes";
import { Footer, Header, VENUE } from "@/components/SiteChrome";
import { addDays, formatDayLong, formatReleaseDate, isValidDate, lagosDate, lagosDayStartIso, naira, nextDays, runtime , nowMs } from "@/lib/format";
import { store } from "@/lib/store";

export const dynamic = "force-dynamic";

export default async function Home({ searchParams }: PageProps<"/">) {
  const sp = await searchParams;
  const today = lagosDate();
  const days = nextDays(7, today);
  const requested = typeof sp.date === "string" ? sp.date : undefined;
  const selected = isValidDate(requested) && days.includes(requested) ? requested : today;

  const [films, upcoming, showtimes] = await Promise.all([
    store.listFilms("now_showing"),
    store.listFilms("coming_soon"),
    store.listShowtimes(lagosDayStartIso(selected), lagosDayStartIso(addDays(selected, 1))),
  ]);
  const now = nowMs();
  const byFilm = new Map<string, typeof showtimes>();
  for (const st of showtimes) byFilm.set(st.filmId, [...(byFilm.get(st.filmId) ?? []), st]);
  const listed = films
    .map((f) => ({ film: f, times: byFilm.get(f.id) ?? [] }))
    .sort((a, b) => Number(b.times.length > 0) - Number(a.times.length > 0));
  const soon = [...upcoming].sort((a, b) => (a.releaseDate ?? "").localeCompare(b.releaseDate ?? ""));

  return (
    <>
      <Header />
      <main id="showtimes" className="mx-auto w-full max-w-6xl scroll-mt-4 px-5 pb-16">
        <section className="pt-6 pb-8">
          <h1 className="font-display text-5xl font-extrabold leading-[0.95] tracking-tight sm:text-7xl">
            Now showing in Lekki
          </h1>
          <p className="mt-4 max-w-xl text-lg text-muted">
            Pick a day and a time, choose your seats and pay online. Show the QR code on your ticket at the door.
          </p>
          <div className="mt-8">
            <DateStrip days={days} selected={selected} basePath="/" today={today} />
          </div>
        </section>

        <h2 className="sr-only">Showtimes for {formatDayLong(selected)}</h2>
        <p className="mb-4 text-sm text-muted" aria-live="polite">
          Showing times for <span className="font-medium text-ink">{formatDayLong(selected)}</span>
        </p>

        <ul className="divide-y divide-line border-y border-line">
          {listed.map(({ film, times }) => (
            <li key={film.id} className="grid grid-cols-[88px_1fr] gap-5 py-6 sm:grid-cols-[120px_1fr]">
              <Link href={`/films/${film.slug}?date=${selected}`} className="self-start overflow-hidden rounded-md">
                <Poster src={film.posterUrl} title={film.title} className="aspect-[27/34] w-full" />
              </Link>
              <div className="min-w-0">
                <p className="text-sm text-muted">
                  {film.genre} <span aria-hidden>/</span> {runtime(film.runtimeMins)} <span aria-hidden>/</span>{" "}
                  <span className="rounded border border-ink/30 px-1 text-xs font-medium text-ink">{film.rating}</span>
                </p>
                <h3 className="mt-1 font-display text-3xl font-extrabold leading-none tracking-tight sm:text-4xl">
                  <Link href={`/films/${film.slug}?date=${selected}`} className="hover:text-magenta">{film.title}</Link>
                </h3>
                <p className="mt-2 hidden max-w-2xl text-muted sm:block">{film.synopsis}</p>
                {times.length ? (
                  <div className="mt-4 flex flex-wrap items-center gap-2.5">
                    {times.map((st) => <ShowtimeStub key={st.id} st={st} now={now} />)}
                    <span className="ml-1 text-sm text-muted">{naira(times[0].price)} per seat, popcorn included</span>
                  </div>
                ) : (
                  <p className="mt-4 text-sm text-muted">Not showing on this day. Try another date.</p>
                )}
              </div>
            </li>
          ))}
        </ul>

        <section id="coming-soon" className="scroll-mt-4 pt-16">
          <h2 className="font-display text-4xl font-extrabold tracking-tight">Coming soon</h2>
          <ul className="-mx-5 mt-6 flex snap-x gap-4 overflow-x-auto px-5 pb-2">
            {soon.map((f) => (
              <li key={f.id} className="w-40 shrink-0 snap-start sm:w-44">
                <Poster src={f.posterUrl} title={f.title} className="aspect-[27/34] w-full rounded-md" />
                <p className="mt-2 font-medium leading-snug">{f.title}</p>
                <p className="text-sm text-muted">
                  {f.releaseDate ? `Opens ${formatReleaseDate(f.releaseDate)}` : "Date to be confirmed"}
                </p>
                {f.trailerUrl && (
                  <a href={f.trailerUrl} target="_blank" rel="noreferrer" className="text-sm font-medium text-magenta hover:underline">
                    Watch trailer
                  </a>
                )}
              </li>
            ))}
          </ul>
        </section>

        <section id="visit" className="mt-16 grid scroll-mt-4 gap-8 rounded-xl bg-card p-6 sm:grid-cols-2 sm:p-10">
          <div>
            <h2 className="font-display text-4xl font-extrabold tracking-tight">Visit us</h2>
            <p className="mt-3 text-lg">{VENUE.address}</p>
            <a href={VENUE.mapUrl} target="_blank" rel="noreferrer" className="mt-2 inline-block font-medium text-magenta hover:underline">
              Get directions
            </a>
            <p className="mt-6 text-muted">{VENUE.hours}</p>
            <p className="text-muted">{VENUE.phones.join(" or ")}</p>
          </div>
          <div>
            <h3 className="font-medium">Ticket prices</h3>
            <dl className="mt-3 divide-y divide-line border-y border-line">
              <div className="flex justify-between py-3"><dt>Regular films</dt><dd className="font-display text-2xl font-extrabold">{naira(9000)}</dd></div>
              <div className="flex justify-between py-3"><dt>Blockbusters</dt><dd className="font-display text-2xl font-extrabold">{naira(10000)}</dd></div>
            </dl>
            <p className="mt-3 text-sm text-muted">Same price every day, including weekends and public holidays. Every ticket includes free popcorn.</p>
          </div>
        </section>
      </main>
      <Footer />
    </>
  );
}
