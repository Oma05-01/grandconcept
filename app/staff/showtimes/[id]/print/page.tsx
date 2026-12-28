import { notFound } from "next/navigation";
import PrintButton from "@/components/PrintButton";
import { formatDayLong, formatTime } from "@/lib/format";
import { requireStaff } from "@/lib/staff-auth";
import { store } from "@/lib/store";

export const dynamic = "force-dynamic";
export const metadata = { title: "Door list — Grand Cinemas staff" };

/** A printable list of every paid ticket for one showing: the backup if the internet drops at the door. */
export default async function DoorList({ params }: PageProps<"/staff/showtimes/[id]/print">) {
  await requireStaff();
  const { id } = await params;
  const st = await store.getShowtime(id);
  if (!st) notFound();
  const sortSeats = (s: string[]) => [...s].sort((a, b) => a.localeCompare(b, undefined, { numeric: true }));
  const paid = (await store.listBookingsForShowtime(id))
    .filter((b) => b.status === "paid")
    .map((b) => ({ ...b, seats: sortSeats(b.seats) }))
    .sort((a, b) => a.seats[0].localeCompare(b.seats[0], undefined, { numeric: true }));
  const online = paid.filter((b) => b.source === "online");
  const boxSeats = paid.filter((b) => b.source === "box_office").reduce((n, b) => n + b.seats.length, 0);
  const printedAt = formatTime(new Date().toISOString());

  return (
    <main className="mx-auto max-w-3xl bg-white px-8 py-8 text-black print:max-w-none print:px-0 print:py-0">
      <div className="flex items-start justify-between gap-6">
        <div>
          <p className="text-sm">Grand Cinemas, door list</p>
          <h1 className="font-display text-4xl font-extrabold leading-none">{st.film.title}</h1>
          <p className="mt-2 text-lg">{formatDayLong(st.startsAt)}, <strong>{formatTime(st.startsAt)}</strong>, {st.screen.name}</p>
        </div>
        <PrintButton />
      </div>
      <p className="mt-3 text-sm">
        {online.length} online bookings ({online.reduce((n, b) => n + b.seats.length, 0)} seats). {boxSeats} seats sold at the box office are not listed.
        Printed at {printedAt}. Bookings made after this time won&apos;t appear, so check new arrivals by reference.
      </p>

      <table className="mt-5 w-full border-collapse text-left text-[13px]">
        <thead>
          <tr className="border-b-2 border-black">
            <th className="w-8 py-2 pr-2 font-semibold">In</th>
            <th className="py-2 pr-3 font-semibold">Seats</th>
            <th className="py-2 pr-3 font-semibold">Reference</th>
            <th className="py-2 pr-3 font-semibold">Name</th>
            <th className="py-2 font-semibold">Phone</th>
          </tr>
        </thead>
        <tbody>
          {online.map((b) => (
            <tr key={b.ref} className="border-b border-black/20 break-inside-avoid">
              <td className="py-2 pr-2">
                <span className="inline-flex h-4 w-4 items-center justify-center border border-black text-[11px]">{b.checkedInAt ? "✓" : ""}</span>
              </td>
              <td className="py-2 pr-3 font-semibold">{b.seats.join(", ")}</td>
              <td className="py-2 pr-3 tabular-nums">{b.ref}</td>
              <td className="py-2 pr-3">{b.customerName}</td>
              <td className="py-2 tabular-nums">{b.customerPhone}</td>
            </tr>
          ))}
          {!online.length && (
            <tr><td colSpan={5} className="py-4">No online bookings for this showing.</td></tr>
          )}
        </tbody>
      </table>
    </main>
  );
}
