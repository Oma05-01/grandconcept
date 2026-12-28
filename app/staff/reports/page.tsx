import { StaffHeader } from "@/components/StaffChrome";
import { formatDayLong, lagosDate, naira } from "@/lib/format";
import { readRange, summarise, type Totals } from "@/lib/reports";
import { requireStaff } from "@/lib/staff-auth";
import { store } from "@/lib/store";

export const dynamic = "force-dynamic";
export const metadata = { title: "Reports — Grand Cinemas staff" };

const field = "mt-1 rounded-md border border-line bg-card px-3 py-2.5";

function Row({ label, t }: { label: string; t: Totals }) {
  return (
    <tr>
      <td className="px-4 py-2.5">{label}</td>
      <td className="px-4 py-2.5 text-right tabular-nums">{t.seatsOnline}</td>
      <td className="px-4 py-2.5 text-right tabular-nums">{t.seatsBoxOffice}</td>
      <td className="px-4 py-2.5 text-right tabular-nums">{naira(t.ticketSales)}</td>
      <td className="px-4 py-2.5 text-right tabular-nums">{t.refundedCount ? `${t.refundedCount} (${naira(t.refundedAmount)})` : "–"}</td>
    </tr>
  );
}

function Table({ title, first, rows }: { title: string; first: string; rows: [string, Totals][] }) {
  return (
    <section className="mt-10">
      <h2 className="text-lg font-medium">{title}</h2>
      <div className="mt-3 overflow-x-auto rounded-lg border border-line bg-card">
        <table className="w-full min-w-[40rem] text-left text-sm">
          <thead className="border-b border-line text-muted">
            <tr>
              <th className="px-4 py-2.5 font-normal">{first}</th>
              <th className="px-4 py-2.5 text-right font-normal">Seats online</th>
              <th className="px-4 py-2.5 text-right font-normal">Seats at box office</th>
              <th className="px-4 py-2.5 text-right font-normal">Ticket sales</th>
              <th className="px-4 py-2.5 text-right font-normal">Refunds</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-line">
            {rows.map(([k, t]) => <Row key={k} label={k} t={t} />)}
          </tbody>
        </table>
      </div>
    </section>
  );
}

export default async function ReportsPage({ searchParams }: PageProps<"/staff/reports">) {
  await requireStaff();
  const range = readRange(await searchParams);
  const bookings = await store.listBookingsForPeriod(range.fromIso, range.toIso);
  const { total, byFilm, byDay } = summarise(bookings);
  const seats = total.seatsOnline + total.seatsBoxOffice;
  const onlineShare = seats ? Math.round((total.seatsOnline / seats) * 100) : 0;
  const csv = `/api/staff/reports?from=${range.from}&to=${range.to}`;

  return (
    <>
      <StaffHeader active="/staff/reports" />
      <main className="mx-auto w-full max-w-6xl px-5 py-8">
        <h1 className="font-display text-4xl font-extrabold tracking-tight">Reports</h1>
        <form method="get" className="mt-5 flex flex-wrap items-end gap-3">
          <label className="block"><span className="text-sm font-medium">From</span><br /><input type="date" name="from" defaultValue={range.from} className={field} /></label>
          <label className="block"><span className="text-sm font-medium">To</span><br /><input type="date" name="to" defaultValue={range.to} max={lagosDate()} className={field} /></label>
          <button className="rounded-md bg-ink px-5 py-2.5 font-medium text-white hover:bg-magenta">Show</button>
          <a href={csv} className="rounded-md border border-line bg-card px-4 py-2.5 font-medium hover:border-ink/40">Download spreadsheet (CSV)</a>
        </form>
        <p className="mt-3 text-sm text-muted">
          Showings from {formatDayLong(range.from)} to {formatDayLong(range.to)}. Ticket sales exclude booking fees and refunds.
        </p>

        <dl className="mt-6 grid grid-cols-2 gap-px overflow-hidden rounded-lg border border-line bg-line sm:grid-cols-4">
          {[
            ["Ticket sales", naira(total.ticketSales)],
            ["Seats sold", seats.toLocaleString()],
            ["Sold online", `${onlineShare}%`],
            ["Booking fees collected", naira(total.bookingFees)],
          ].map(([k, v]) => (
            <div key={k} className="bg-card px-4 py-3">
              <dt className="text-sm text-muted">{k}</dt>
              <dd className="font-display text-3xl font-extrabold">{v}</dd>
            </div>
          ))}
        </dl>

        {bookings.length ? (
          <>
            <Table title="By film" first="Film" rows={byFilm} />
            <Table title="By day" first="Day" rows={byDay.map(([d, t]) => [formatDayLong(d), t])} />
          </>
        ) : (
          <p className="mt-8 rounded-lg border border-dashed border-line p-6 text-muted">No sales for showings in these dates.</p>
        )}
      </main>
    </>
  );
}
