import Link from "next/link";
import { notFound } from "next/navigation";
import BoxOfficeSeatMap, { type SeatState } from "@/components/BoxOfficeSeatMap";
import RefundButton from "@/components/RefundButton";
import { SalesBar, SalesLegend, StaffHeader } from "@/components/StaffChrome";
import { formatDayLong, formatTime, lagosDate, lagosDayStartIso, addDays, naira } from "@/lib/format";
import { requireStaff } from "@/lib/staff-auth";
import { store } from "@/lib/store";

export const dynamic = "force-dynamic";
export const metadata = { title: "Showing — Grand Cinemas staff" };

const STATUS: Record<string, string> = { paid: "Paid", held: "Paying now", expired: "Hold ran out", cancelled: "Cancelled, refund due", refunded: "Refunded" };

export default async function StaffShowtime({ params }: PageProps<"/staff/showtimes/[id]">) {
  await requireStaff();
  const { id } = await params;
  const st = await store.getShowtime(id);
  if (!st) notFound();
  const day = lagosDate(new Date(st.startsAt));
  const [bookings, [stats]] = await Promise.all([
    store.listBookingsForShowtime(id),
    store.listShowtimeStats(lagosDayStartIso(day), lagosDayStartIso(addDays(day, 1))).then((all) => all.filter((s) => s.id === id)),
  ]);

  const seats: Record<string, SeatState> = {};
  for (const b of bookings) {
    if (b.status !== "paid" && b.status !== "held") continue;
    for (const s of b.seats) {
      seats[s] = b.status === "held" ? "held" : b.source === "box_office" ? (b.checkedInAt ? "box_in" : "box") : b.checkedInAt ? "online_in" : "online";
    }
  }
  const sold = stats ? stats.soldOnline + stats.soldBoxOffice : 0;
  const visible = bookings.filter((b) => b.status !== "expired");

  return (
    <>
      <StaffHeader active="/staff" />
      <main className="mx-auto w-full max-w-6xl px-5 py-8">
        <Link href={`/staff?date=${day}`} className="text-sm text-muted hover:text-ink">Back to {formatDayLong(day)}</Link>
        <div className="mt-3 flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="font-display text-4xl font-extrabold leading-none tracking-tight">{st.film.title}</h1>
            <p className="mt-2 text-muted">
              {formatDayLong(st.startsAt)}, <span className="font-medium text-ink">{formatTime(st.startsAt)}</span>, {st.screen.name}, {naira(st.price)} per seat
            </p>
          </div>
          {stats && (
            <div className="w-full sm:w-72">
              <SalesBar capacity={stats.capacity} online={stats.soldOnline} boxOffice={stats.soldBoxOffice} held={stats.held} />
              <p className="mt-1.5 flex justify-between text-sm text-muted">
                <span><span className="font-medium text-ink">{sold}</span> of {stats.capacity} sold</span>
                <span>{stats.checkedIn} admitted</span>
              </p>
            </div>
          )}
        </div>

        <section className="mt-8 rounded-xl bg-hall p-5 text-white sm:p-8">
          <BoxOfficeSeatMap showtimeId={st.id} screen={st.screen} seats={seats} price={st.price} />
        </section>
        <div className="mt-3"><SalesLegend /></div>

        <section className="mt-10">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-lg font-medium">Tickets for this showing</h2>
            <Link href={`/staff/showtimes/${st.id}/print`} target="_blank" className="rounded-md border border-line bg-card px-3 py-2 text-sm hover:border-ink/40">
              Print door list
            </Link>
          </div>
          {visible.length ? (
            <div className="mt-3 overflow-x-auto rounded-lg border border-line bg-card">
              <table className="w-full min-w-[50rem] text-left text-sm">
                <thead className="border-b border-line text-muted">
                  <tr>
                    <th className="px-4 py-2.5 font-normal">Reference</th>
                    <th className="px-4 py-2.5 font-normal">Customer</th>
                    <th className="px-4 py-2.5 font-normal">Seats</th>
                    <th className="px-4 py-2.5 font-normal">Amount</th>
                    <th className="px-4 py-2.5 font-normal">Status</th>
                    <th className="px-4 py-2.5 font-normal">At the door</th>
                    <th className="px-4 py-2.5 font-normal"><span className="sr-only">Actions</span></th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {visible.map((b) => (
                    <tr key={b.ref} className="align-top">
                      <td className="px-4 py-3 font-medium tabular-nums">{b.ref}</td>
                      <td className="px-4 py-3">
                        {b.source === "box_office" ? <span className="text-muted">Box office sale</span> : (
                          <>
                            {b.customerName}
                            <span className="block text-muted">{b.customerPhone}</span>
                          </>
                        )}
                      </td>
                      <td className="px-4 py-3">{[...b.seats].sort((x, y) => x.localeCompare(y, undefined, { numeric: true })).join(", ")}</td>
                      <td className="px-4 py-3">{naira(b.amount)}</td>
                      <td className={`px-4 py-3 ${b.status === "cancelled" ? "font-medium text-magenta" : ""}`}>{STATUS[b.status] ?? b.status}</td>
                      <td className="px-4 py-3">{b.checkedInAt ? `Admitted ${formatTime(b.checkedInAt)}` : <span className="text-muted">Not yet</span>}</td>
                      <td className="px-4 py-3 text-right">
                        {b.status === "paid" && <RefundButton refCode={b.ref} amount={b.amount} boxOffice={b.source === "box_office"} />}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <p className="mt-3 text-muted">No tickets sold yet.</p>
          )}
        </section>
      </main>
    </>
  );
}
