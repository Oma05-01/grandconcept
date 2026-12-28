import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { Footer, Header, VENUE } from "@/components/SiteChrome";
import { formatDayLong, formatTime, naira } from "@/lib/format";
import { store } from "@/lib/store";
import { ticketQrSvg } from "@/lib/ticket";
import { emailConfigured } from "@/lib/email";

export const dynamic = "force-dynamic";
export const metadata = { title: "Your ticket — Grand Cinemas Lekki" };

export default async function TicketPage({ params }: PageProps<"/ticket/[ref]">) {
  const { ref } = await params;
  const booking = await store.getBookingByRef(ref);
  if (!booking) notFound();
  if (booking.status !== "paid") redirect(`/checkout/${booking.ref}`);
  const st = await store.getShowtime(booking.showtimeId);
  if (!st) notFound();
  const qr = await ticketQrSvg(booking.ref);
  const seats = [...booking.seats].sort((a, b) => a.localeCompare(b, undefined, { numeric: true }));
  const [time, ampm] = formatTime(st.startsAt).split(/\s/);

  return (
    <>
      <Header />
      <main className="mx-auto w-full max-w-md flex-1 px-5 pb-16">
        <h1 className="font-display text-4xl font-extrabold tracking-tight">You&apos;re booked</h1>
        <p className="mt-2 text-muted">
          Show this QR code at the door.{" "}
          {emailConfigured() && booking.source === "online"
            ? <>We&apos;ve also emailed it to <span className="text-ink">{booking.customerEmail}</span>.</>
            : <>Take a screenshot or keep this page open, since it&apos;s your ticket.</>}
        </p>

        <article className="mt-6 overflow-hidden rounded-2xl bg-card shadow-[0_1px_0_var(--color-line),0_20px_40px_-24px_rgba(29,20,38,0.35)]" aria-label="Ticket">
          <div className="bg-ink px-6 py-5 text-white">
            <p className="text-sm text-white/60">{st.film.rating} <span aria-hidden>/</span> {st.screen.name}</p>
            <p className="mt-1 font-display text-3xl font-extrabold leading-none">{st.film.title}</p>
          </div>
          <div className="grid grid-cols-3 gap-4 px-6 py-5">
            <div className="col-span-2">
              <p className="text-xs text-muted">Date</p>
              <p className="font-medium">{formatDayLong(st.startsAt)}</p>
            </div>
            <div>
              <p className="text-xs text-muted">Time</p>
              <p className="font-display text-2xl font-extrabold leading-none">{time}<span className="text-base"> {ampm}</span></p>
            </div>
            <div className="col-span-2">
              <p className="text-xs text-muted">Seats</p>
              <p className="font-display text-2xl font-extrabold leading-none">{seats.join(", ")}</p>
            </div>
            <div>
              <p className="text-xs text-muted">Paid</p>
              <p className="font-medium">{naira(booking.amount)}</p>
            </div>
          </div>
          <div className="perforation relative mx-6 h-3">
            <span className="absolute -left-9 top-1/2 h-6 w-6 -translate-y-1/2 rounded-full bg-paper" />
            <span className="absolute -right-9 top-1/2 h-6 w-6 -translate-y-1/2 rounded-full bg-paper" />
          </div>
          <div className="flex flex-col items-center px-6 pt-5 pb-6">
            <div className="w-48" role="img" aria-label={`QR code for booking ${booking.ref}`} dangerouslySetInnerHTML={{ __html: qr }} />
            <p className="mt-3 font-display text-xl font-semibold tracking-wide">{booking.ref}</p>
            <p className="text-sm text-muted">Includes free popcorn for each seat</p>
          </div>
        </article>

        <p className="mt-6 text-sm text-muted">
          {VENUE.address}.{" "}
          <a href={VENUE.mapUrl} target="_blank" rel="noreferrer" className="font-medium text-magenta hover:underline">Get directions</a>
        </p>
        <Link href="/" className="mt-2 inline-block text-sm text-muted hover:text-ink">Back to showtimes</Link>
      </main>
      <Footer />
    </>
  );
}
