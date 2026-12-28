import Link from "next/link";
import RefundButton from "@/components/RefundButton";
import { StaffHeader } from "@/components/StaffChrome";
import { formatDayLong, formatTime, naira } from "@/lib/format";
import { requireStaff } from "@/lib/staff-auth";
import { store } from "@/lib/store";

export const dynamic = "force-dynamic";
export const metadata = { title: "Find a booking — Grand Cinemas staff" };

const STATUS: Record<string, string> = { paid: "Paid", held: "Paying now", expired: "Hold ran out", cancelled: "Cancelled, refund due", refunded: "Refunded" };

export default async function BookingsPage({ searchParams }: PageProps<"/staff/bookings">) {
  await requireStaff();
  const sp = await searchParams;
  const q = typeof sp.q === "string" ? sp.q.trim() : "";
  const results = q.length >= 2 ? await store.searchBookings(q) : [];

  return (
    <>
      <StaffHeader active="/staff/bookings" />
      <main className="mx-auto w-full max-w-6xl px-5 py-8">
        <h1 className="font-display text-4xl font-extrabold tracking-tight">Find a booking</h1>
        <p className="mt-1 text-muted">For customers who call about a booking, lost their ticket or need a refund.</p>
        <form method="get" className="mt-5 flex max-w-xl gap-2" role="search">
          <label htmlFor="q" className="sr-only">Name, phone, email or reference</label>
          <input
            id="q"
            name="q"
            defaultValue={q}
            autoFocus
            placeholder="Name, phone, email or reference"
            className="min-w-0 flex-1 rounded-md border border-line bg-card px-3 py-3"
          />
          <button className="rounded-md bg-ink px-5 py-3 font-medium text-white hover:bg-magenta">Search</button>
        </form>

        {q.length >= 2 && (
          <section className="mt-8">
            <h2 className="text-lg font-medium" aria-live="polite">
              {results.length ? `${results.length} ${results.length === 1 ? "booking" : "bookings"} found` : `No bookings match "${q}".`}
            </h2>
            {!results.length && <p className="mt-1 text-muted">Check the spelling, or try the phone number or the reference on their ticket.</p>}
            {results.length > 0 && (
              <div className="mt-3 overflow-x-auto rounded-lg border border-line bg-card">
                <table className="w-full min-w-[56rem] text-left text-sm">
                  <thead className="border-b border-line text-muted">
                    <tr>
                      <th className="px-4 py-2.5 font-normal">Reference</th>
                      <th className="px-4 py-2.5 font-normal">Customer</th>
                      <th className="px-4 py-2.5 font-normal">Showing</th>
                      <th className="px-4 py-2.5 font-normal">Seats</th>
                      <th className="px-4 py-2.5 font-normal">Amount</th>
                      <th className="px-4 py-2.5 font-normal">Status</th>
                      <th className="px-4 py-2.5 font-normal"><span className="sr-only">Actions</span></th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-line">
                    {results.map((b) => (
                      <tr key={b.ref} className="align-top">
                        <td className="px-4 py-3 font-medium tabular-nums">
                          <Link href={`/staff/showtimes/${b.showtimeId}`} className="hover:text-magenta">{b.ref}</Link>
                        </td>
                        <td className="px-4 py-3">
                          {b.source === "box_office" ? <span className="text-muted">Box office sale</span> : (
                            <>
                              {b.customerName}
                              <span className="block text-muted">{b.customerPhone}</span>
                              <span className="block text-muted">{b.customerEmail}</span>
                            </>
                          )}
                        </td>
                        <td className="px-4 py-3">
                          {b.filmTitle}
                          <span className="block text-muted">{formatDayLong(b.startsAt)}, {formatTime(b.startsAt)}, {b.screenName}</span>
                        </td>
                        <td className="px-4 py-3">{[...b.seats].sort((x, y) => x.localeCompare(y, undefined, { numeric: true })).join(", ")}</td>
                        <td className="px-4 py-3">{naira(b.amount)}</td>
                        <td className="px-4 py-3">
                          {STATUS[b.status] ?? b.status}
                          {b.checkedInAt && <span className="block text-muted">Admitted {formatTime(b.checkedInAt)}</span>}
                        </td>
                        <td className="px-4 py-3 text-right">
                          {b.status === "paid" && <RefundButton refCode={b.ref} amount={b.amount} boxOffice={b.source === "box_office"} />}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        )}
      </main>
    </>
  );
}
