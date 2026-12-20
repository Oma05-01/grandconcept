import Link from "next/link";
import { DateStrip } from "@/components/Showtimes";
import { SalesBar, SalesLegend, StaffHeader } from "@/components/StaffChrome";
import { addDays, formatDayLong, formatTime, isValidDate, lagosDate, lagosDayStartIso, naira, nextDays, nowMs } from "@/lib/format";
import { requireStaff } from "@/lib/staff-auth";
import { store } from "@/lib/store";

export const dynamic = "force-dynamic";
export const metadata = { title: "Showings — Grand Cinemas staff" };

export default async function StaffHome({ searchParams }: PageProps<"/staff">) {
  await requireStaff();
  const sp = await searchParams;
  const today = lagosDate();
  const days = nextDays(7, today);
  const requested = typeof sp.date === "string" ? sp.date : undefined;
  const selected = isValidDate(requested) && days.includes(requested) ? requested : today;
  const shows = await store.listShowtimeStats(lagosDayStartIso(selected), lagosDayStartIso(addDays(selected, 1)));
  const now = nowMs();

  const totals = shows.reduce(
    (t, s) => ({
      seats: t.seats + s.soldOnline + s.soldBoxOffice,
      online: t.online + s.soldOnline,
      revenue: t.revenue + (s.soldOnline + s.soldBoxOffice) * s.price,
      admitted: t.admitted + s.checkedIn,
    }),
    { seats: 0, online: 0, revenue: 0, admitted: 0 },
  );

  return (
    <>
      <StaffHeader active="/staff" />
      <main className="mx-auto w-full max-w-6xl px-5 py-8">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <h1 className="font-display text-4xl font-extrabold tracking-tight">{formatDayLong(selected)}</h1>
          <Link href="/staff/checkin" className="rounded-md bg-magenta px-5 py-3 font-medium text-white hover:bg-magenta-dark">
            Open ticket scanner
          </Link>
        </div>
        <div className="mt-6">
          <DateStrip days={days} selected={selected} basePath="/staff" today={today} />
        </div>

        <dl className="mt-8 grid grid-cols-2 gap-px overflow-hidden rounded-lg border border-line bg-line sm:grid-cols-4">
          {[
            ["Seats sold", totals.seats.toLocaleString()],
            ["Sold online", totals.online.toLocaleString()],
            ["Ticket sales", naira(totals.revenue)],
            ["Admitted so far", totals.admitted.toLocaleString()],
          ].map(([k, v]) => (
            <div key={k} className="bg-card px-4 py-3">
              <dt className="text-sm text-muted">{k}</dt>
              <dd className="font-display text-3xl font-extrabold">{v}</dd>
            </div>
          ))}
        </dl>

        <div className="mt-8 flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-lg font-medium">{shows.length} showings</h2>
          <SalesLegend />
        </div>

        {shows.length ? (
          <ul className="mt-3 divide-y divide-line rounded-lg border border-line bg-card">
            {shows.map((s) => {
              const sold = s.soldOnline + s.soldBoxOffice;
              const started = Date.parse(s.startsAt) <= now;
              return (
                <li key={s.id}>
                  <Link href={`/staff/showtimes/${s.id}`} className="grid grid-cols-[5.5rem_1fr] items-center gap-4 px-4 py-4 hover:bg-paper sm:grid-cols-[6.5rem_1fr_16rem]">
                    <span className={`font-display text-2xl font-extrabold tabular-nums ${started ? "text-muted" : ""}`}>{formatTime(s.startsAt)}</span>
                    <span className="min-w-0">
                      <span className="block truncate font-medium">{s.film.title}</span>
                      <span className="text-sm text-muted">{s.screen.name}{started ? ", started" : ""}</span>
                    </span>
                    <span className="col-span-2 sm:col-span-1">
                      <SalesBar capacity={s.capacity} online={s.soldOnline} boxOffice={s.soldBoxOffice} held={s.held} />
                      <span className="mt-1.5 flex justify-between text-sm text-muted">
                        <span><span className="font-medium text-ink">{sold}</span> of {s.capacity} sold</span>
                        <span>{s.checkedIn} admitted</span>
                      </span>
                    </span>
                  </Link>
                </li>
              );
            })}
          </ul>
        ) : (
          <p className="mt-3 rounded-lg border border-dashed border-line p-6 text-muted">
            No showings on this day yet. <Link href={`/staff/schedule?date=${selected}`} className="font-medium text-magenta hover:underline">Add one in Schedule</Link>.
          </p>
        )}
      </main>
    </>
  );
}
