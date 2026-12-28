import Link from "next/link";
import { notFound } from "next/navigation";
import SeatPicker from "@/components/SeatPicker";
import { Poster } from "@/components/Showtimes";
import { Header } from "@/components/SiteChrome";
import { formatDayMonth, formatTime, formatWeekday, lagosDate, naira, nowMs, runtime } from "@/lib/format";
import { feeSettings } from "@/lib/fees";
import { store } from "@/lib/store";

export const dynamic = "force-dynamic";

export const metadata = { title: "Choose your seats — Grand Cinemas Lekki" };

export default async function BookPage({ params }: PageProps<"/book/[showtimeId]">) {
  const { showtimeId } = await params;
  const st = await store.getShowtime(showtimeId);
  if (!st) notFound();
  const taken = await store.getTakenSeats(st.id);
  const started = Date.parse(st.startsAt) <= nowMs();

  return (
    <div className="hall flex min-h-dvh flex-col bg-hall text-white">
      <Header dark />
      <main className="mx-auto w-full max-w-5xl flex-1 px-5 pb-40">
        <div className="mt-2 flex gap-5">
          <Poster src={st.film.posterUrl} title={st.film.title} className="aspect-[27/34] w-20 shrink-0 self-start rounded-md sm:w-24" />
          <div className="min-w-0 flex-1">
            <h1 className="font-display text-4xl font-extrabold leading-[0.95] tracking-tight sm:text-5xl">{st.film.title}</h1>
            <dl className="mt-4 flex flex-wrap gap-x-7 gap-y-3 [&_dd]:flex [&_dd]:h-8 [&_dd]:items-end">
              <div>
                <dt className="text-xs text-white/50">{formatWeekday(st.startsAt)}</dt>
                <dd className="font-medium">{formatDayMonth(st.startsAt)}</dd>
              </div>
              <div>
                <dt className="text-xs text-white/50">Starts</dt>
                <dd className="font-display text-3xl font-extrabold leading-none">
                  {formatTime(st.startsAt).split(/\s/)[0]}<span className="ml-0.5 text-lg font-semibold">{formatTime(st.startsAt).split(/\s/)[1]}</span>
                </dd>
              </div>
              <div>
                <dt className="text-xs text-white/50">Where</dt>
                <dd className="font-medium">{st.screen.name}</dd>
              </div>
              {st.film.runtimeMins > 0 && (
                <div>
                  <dt className="text-xs text-white/50">Length</dt>
                  <dd className="font-medium">{runtime(st.film.runtimeMins)}</dd>
                </div>
              )}
              <div>
                <dt className="text-xs text-white/50">Price</dt>
                <dd className="font-medium">{naira(st.price)} a seat</dd>
              </div>
            </dl>
            <Link
              href={`/films/${st.film.slug}?date=${lagosDate(new Date(st.startsAt))}#showtimes`}
              className="mt-4 inline-flex items-center gap-1.5 rounded-full border border-white/20 px-3.5 py-1.5 text-sm text-white/80 transition-colors hover:border-white/50 hover:text-white"
            >
              <svg aria-hidden width="14" height="14" viewBox="0 0 16 16" fill="none"><path d="M10 3 5 8l5 5" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" /></svg>
              Change time
            </Link>
          </div>
        </div>

        {started ? (
          <p className="mt-12 rounded-lg bg-hall-2 p-6 text-white/80">
            This showing has already started, so online booking is closed.{" "}
            <Link href="/#showtimes" className="font-medium text-white underline">See other times</Link>
          </p>
        ) : (
          <SeatPicker showtimeId={st.id} screen={st.screen} taken={taken} price={st.price} fees={feeSettings()} />
        )}
      </main>
    </div>
  );
}
