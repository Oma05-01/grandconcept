import Link from "next/link";
import { notFound } from "next/navigation";
import SeatPicker from "@/components/SeatPicker";
import { Poster } from "@/components/Showtimes";
import { Header } from "@/components/SiteChrome";
import { formatDayLong, formatTime, lagosDate, naira, runtime , nowMs } from "@/lib/format";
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
        <Link href={`/films/${st.film.slug}?date=${lagosDate(new Date(st.startsAt))}`} className="text-sm text-white/60 hover:text-white">
          Back to {st.film.title}
        </Link>
        <div className="mt-5 flex items-center gap-4">
          <Poster src={st.film.posterUrl} title={st.film.title} className="aspect-[27/34] w-16 shrink-0 rounded" />
          <div className="min-w-0">
            <h1 className="font-display text-3xl font-extrabold leading-none tracking-tight sm:text-4xl">{st.film.title}</h1>
            <p className="mt-2 text-white/70">
              {formatDayLong(st.startsAt)}, <span className="font-medium text-white">{formatTime(st.startsAt)}</span>
              <span aria-hidden> / </span>{st.screen.name}<span aria-hidden> / </span>{runtime(st.film.runtimeMins)}
              <span aria-hidden> / </span>{naira(st.price)} per seat
            </p>
          </div>
        </div>

        {started ? (
          <p className="mt-12 rounded-lg bg-hall-2 p-6 text-white/80">
            This showing has already started, so online booking is closed.{" "}
            <Link href="/#showtimes" className="font-medium text-white underline">See other times</Link>
          </p>
        ) : (
          <SeatPicker showtimeId={st.id} screen={st.screen} taken={taken} price={st.price} />
        )}
      </main>
    </div>
  );
}
