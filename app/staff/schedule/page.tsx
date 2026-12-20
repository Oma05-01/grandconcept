import Link from "next/link";
import { DateStrip } from "@/components/Showtimes";
import { StaffHeader } from "@/components/StaffChrome";
import { addDays, formatDayLong, formatTime, isValidDate, lagosDate, lagosDayStartIso, naira, nextDays } from "@/lib/format";
import { requireStaff } from "@/lib/staff-auth";
import { store } from "@/lib/store";

export const dynamic = "force-dynamic";
export const metadata = { title: "Schedule — Grand Cinemas staff" };

const field = "mt-1 w-full rounded-md border border-line bg-card px-3 py-2.5 focus:border-ink/40";

export default async function SchedulePage({ searchParams }: PageProps<"/staff/schedule">) {
  await requireStaff();
  const sp = await searchParams;
  const today = lagosDate();
  const days = nextDays(14, today);
  const requested = typeof sp.date === "string" ? sp.date : undefined;
  const selected = isValidDate(requested) && requested >= today ? requested : today;
  const notice = typeof sp.notice === "string" ? sp.notice : null;
  const error = typeof sp.error === "string" ? sp.error : null;

  const [shows, films, screens] = await Promise.all([
    store.listShowtimeStats(lagosDayStartIso(selected), lagosDayStartIso(addDays(selected, 1))),
    store.listFilms(),
    store.listScreens(),
  ]);
  const bookable = films.filter((f) => f.status === "now_showing");

  return (
    <>
      <StaffHeader active="/staff/schedule" />
      <main className="mx-auto w-full max-w-6xl px-5 py-8">
        <h1 className="font-display text-4xl font-extrabold tracking-tight">Schedule</h1>
        <div className="mt-5">
          <DateStrip days={days} selected={selected} basePath="/staff/schedule" today={today} />
        </div>

        {(notice || error) && (
          <p role={error ? "alert" : "status"} className={`mt-6 rounded-md px-4 py-3 text-sm ${error ? "bg-magenta/10 text-magenta-dark" : "bg-[#1f7a4d]/10 text-[#1f7a4d]"}`}>
            {error ?? notice}
          </p>
        )}

        <div className="mt-8 grid gap-10 lg:grid-cols-[1fr_22rem]">
          <section>
            <h2 className="text-lg font-medium">{formatDayLong(selected)}</h2>
            {shows.length ? (
              <ul className="mt-3 divide-y divide-line rounded-lg border border-line bg-card">
                {shows.map((s) => {
                  const sold = s.soldOnline + s.soldBoxOffice + s.held;
                  return (
                    <li key={s.id} className="flex flex-wrap items-center gap-x-4 gap-y-2 px-4 py-3">
                      <span className="w-20 font-display text-2xl font-extrabold tabular-nums">{formatTime(s.startsAt)}</span>
                      <span className="min-w-0 flex-1">
                        <Link href={`/staff/showtimes/${s.id}`} className="font-medium hover:text-magenta">{s.film.title}</Link>
                        <span className="block text-sm text-muted">{s.screen.name}, {naira(s.price)}, {sold} sold</span>
                      </span>
                      {sold === 0 ? (
                        <form action="/api/staff/showtimes/delete" method="post">
                          <input type="hidden" name="id" value={s.id} />
                          <input type="hidden" name="date" value={selected} />
                          <button className="rounded-md px-3 py-2 text-sm text-muted hover:bg-magenta/10 hover:text-magenta-dark">Delete</button>
                        </form>
                      ) : (
                        <span className="text-sm text-muted">Has sales</span>
                      )}
                    </li>
                  );
                })}
              </ul>
            ) : (
              <p className="mt-3 rounded-lg border border-dashed border-line p-6 text-muted">No showings on this day yet.</p>
            )}
          </section>

          <section className="self-start rounded-xl border border-line bg-card p-5">
            <h2 className="text-lg font-medium">Add a showing</h2>
            <form action="/api/staff/showtimes" method="post" className="mt-4 space-y-4">
              <label className="block">
                <span className="text-sm font-medium">Film</span>
                <select name="filmId" required className={field}>
                  {bookable.map((f) => <option key={f.id} value={f.id}>{f.title}</option>)}
                </select>
              </label>
              <label className="block">
                <span className="text-sm font-medium">Screen</span>
                <select name="screenId" required className={field}>
                  {screens.map((s) => <option key={s.id} value={s.id}>{s.name} ({s.rows.length * s.seatsPerRow} seats)</option>)}
                </select>
              </label>
              <div className="grid grid-cols-2 gap-3">
                <label className="block">
                  <span className="text-sm font-medium">Date</span>
                  <input type="date" name="date" required defaultValue={selected} min={today} className={field} />
                </label>
                <label className="block">
                  <span className="text-sm font-medium">Start time</span>
                  <input type="time" name="time" required defaultValue="18:00" className={field} />
                </label>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <label className="block">
                  <span className="text-sm font-medium">Price (₦)</span>
                  <input type="number" name="price" required min={0} step={500} defaultValue={10000} className={field} />
                </label>
                <label className="block">
                  <span className="text-sm font-medium">Repeat for</span>
                  <select name="repeat" defaultValue="1" className={field}>
                    <option value="1">This day only</option>
                    <option value="7">7 days</option>
                    <option value="14">14 days</option>
                  </select>
                </label>
              </div>
              <button className="w-full rounded-md bg-ink px-5 py-3 font-medium text-white hover:bg-magenta">Add showing</button>
              <p className="text-sm text-muted">Showings that would overlap another film on the same screen are skipped.</p>
            </form>
          </section>
        </div>
      </main>
    </>
  );
}
